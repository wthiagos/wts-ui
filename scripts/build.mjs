/*
 * Zero-dependency build: produces single-line dist/wts-ui.min.css and
 * dist/wts-ui.min.js (all modules bundled, no dependencies).
 * Usage: node scripts/build.mjs [--out <directory>]
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Script } from 'node:vm';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const SRC = path.join(ROOT, 'src');
const outFlag = process.argv.indexOf('--out');
const DIST =
  outFlag >= 0 && process.argv[outFlag + 1]
    ? path.resolve(process.cwd(), process.argv[outFlag + 1])
    : path.join(ROOT, 'dist');

const CSS_FILES = ['tokens.css', 'themes.css', 'base.css', 'components.css', 'motion.css'];

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} kB`;
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .trim();
}

async function buildCss() {
  const parts = [];
  for (const file of CSS_FILES) {
    parts.push(await readFile(path.join(SRC, file), 'utf8'));
  }
  const source = parts.join('\n');
  const min = minifyCss(source);
  const opens = (min.match(/{/g) ?? []).length;
  const closes = (min.match(/}/g) ?? []).length;
  if (opens !== closes) throw new Error('CSS brace mismatch after minification');
  if (/[\r\n]/.test(min)) throw new Error('CSS output is not single-line');
  return { min, sourceBytes: Buffer.byteLength(source), bytes: Buffer.byteLength(min) };
}

/* ---------------- Tiny JS lexer/minifier (safe for our ES modules) ---------------- */
const REGEX_KEYWORDS = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void',
  'throw', 'case', 'do', 'else', 'yield', 'await',
]);
const PUNCTUATORS = [
  '>>>=', '===', '!==', '>>>', '**=', '<<=', '>>=', '&&=', '||=', '??=',
  '...', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>',
];
const NUMBER_RE = /^(?:0[xX][0-9a-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?n?)/;

function tokenizeJs(source) {
  const tokens = [];
  let i = 0;
  const n = source.length;

  const push = (text, kind) => {
    tokens.push({ text, kind });
  };
  const regexAllowed = () => {
    const prev = tokens[tokens.length - 1];
    if (!prev) return true;
    if (prev.kind === 'word') return REGEX_KEYWORDS.has(prev.text);
    if (prev.kind === 'punct') {
      return ![')', ']', '}', '.', '++', '--'].includes(prev.text);
    }
    return false;
  };

  while (i < n) {
    const ch = source[i];

    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v') {
      i += 1;
      continue;
    }

    if (ch === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n' && source[i] !== '\r') i += 1;
      continue;
    }

    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < n) {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      push(source.slice(i, j), 'string');
      i = j;
      continue;
    }

    if (ch === '`') {
      let j = i + 1;
      while (j < n) {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source[j] === '`') {
          j += 1;
          break;
        }
        j += 1;
      }
      const raw = source.slice(i, j).replace(/\r\n?|\n/g, '\\n');
      push(raw, 'template');
      i = j;
      continue;
    }

    if (ch === '/' && regexAllowed()) {
      let j = i + 1;
      let inClass = false;
      while (j < n) {
        const c = source[j];
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          j += 1;
          break;
        } else if (c === '\n' || c === '\r') {
          break;
        }
        j += 1;
      }
      while (j < n && /[a-z]/i.test(source[j])) j += 1;
      push(source.slice(i, j), 'regex');
      i = j;
      continue;
    }

    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_$]/.test(source[j])) j += 1;
      push(source.slice(i, j), 'word');
      i = j;
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(source[i + 1] ?? ''))) {
      const match = NUMBER_RE.exec(source.slice(i));
      const text = match ? match[0] : ch;
      push(text, 'number');
      i += text.length;
      continue;
    }

    let matched = null;
    for (const punct of PUNCTUATORS) {
      if (source.startsWith(punct, i)) {
        matched = punct;
        break;
      }
    }
    if (matched) {
      push(matched, 'punct');
      i += matched.length;
      continue;
    }
    push(ch, 'punct');
    i += 1;
  }

  return tokens;
}

function minifyJs(source) {
  const tokens = tokenizeJs(source);
  let out = '';
  const kind = (token) => token.kind;
  const isWordish = (token) => kind(token) === 'word' || kind(token) === 'number';

  for (let index = 0; index < tokens.length; index += 1) {
    const current = tokens[index];
    const prev = tokens[index - 1];
    let space = false;

    if (prev) {
      const a = prev.text;
      const b = current.text;
      const last = a[a.length - 1];
      const first = b[0];

      if ((isWordish(prev) || prev.kind === 'string' || prev.kind === 'template' || prev.kind === 'regex') && isWordish(current)) {
        space = true;
      }
      if (isWordish(prev) && (current.kind === 'string' || current.kind === 'template' || current.kind === 'regex')) {
        space = true;
      }
      if (last === '+' && (first === '+' || first === '=')) space = true;
      if (last === '-' && (first === '-' || first === '=')) space = true;
      if (last === '/' && (first === '/' || first === '*')) space = true;
      if (last === '<' && (first === '!' || first === '-')) space = true;
      if (last === '?' && (first === '?' || first === '.')) space = true;
      if (prev.kind === 'number' && first === '.') space = true;
    }

    if (space) out += ' ';
    out += current.text;
  }
  return out;
}

/* ---------------- Tiny ESM bundle for src/* ---------------- */
async function listJsFiles(dir, prefix = '') {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await listJsFiles(path.join(dir, entry.name), rel)));
    else if (entry.name.endsWith('.js')) out.push(rel);
  }
  return out;
}

function resolveModuleId(fromId, specifier) {
  if (!specifier.startsWith('.')) throw new Error(`Unexpected bare import ${specifier} in ${fromId}`);
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(fromId), specifier));
  if (resolved.startsWith('..')) throw new Error(`Import escapes src/: ${specifier} in ${fromId}`);
  return resolved;
}

function transformModule(id, source, entryExports) {
  let code = source;
  const exportedDeclarations = [];

  code = code.replace(
    /^import\s+['"]([^'"]+)['"]\s*;?/gm,
    (_, specifier) => `__require(${JSON.stringify(resolveModuleId(id, specifier))});`
  );

  code = code.replace(
    /^import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]\s*;?/gm,
    (_, names, specifier) => {
      const bindings = names
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => part.replace(/\s+as\s+/, ': '));
      return `const { ${bindings.join(', ')} } = __require(${JSON.stringify(resolveModuleId(id, specifier))});`;
    }
  );

  let reexportCounter = 0;
  code = code.replace(
    /^export\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]\s*;?/gm,
    (_, names, specifier) => {
      const target = resolveModuleId(id, specifier);
      const variable = `__reexport${reexportCounter++}`;
      const specs = names
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const [original, alias = original] = part.split(/\s+as\s+/);
          if (id === 'index.js') entryExports.push(alias);
          return { original: original.trim(), alias: alias.trim() };
        });
      const assigns = specs
        .map(({ original, alias }) => `exports.${alias}=${variable}.${original};`)
        .join('');
      return `const ${variable}=__require(${JSON.stringify(target)});${assigns}`;
    }
  );

  code = code.replace(
    /^export\s+(async\s+function|function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm,
    (_, kind, name) => {
      exportedDeclarations.push(name);
      return `${kind} ${name}`;
    }
  );

  if (/^\s*export\s/m.test(code)) {
    throw new Error(`Unhandled export syntax in ${id}`);
  }
  if (/^\s*import\s/m.test(code)) {
    throw new Error(`Unhandled import syntax in ${id}`);
  }

  if (exportedDeclarations.length > 0) {
    code += '\n' + exportedDeclarations.map((name) => `exports.${name}=${name};`).join('');
  }
  return code;
}

async function buildJs() {
  const files = await listJsFiles(SRC);
  const entryExports = [];
  const factories = [];
  for (const id of files.sort()) {
    const source = await readFile(path.join(SRC, id), 'utf8');
    const transformed = transformModule(id, source, entryExports);
    factories.push(
      `${JSON.stringify(id)}:function(module,exports,__require){\n${transformed}\n}`
    );
  }
  if (!files.includes('index.js')) throw new Error('src/index.js is missing');
  if (entryExports.length === 0) throw new Error('No exports found in src/index.js');

  const uniqueExports = [...new Set(entryExports)];
  const bundle = [
    'const __modules={',
    factories.join(',\n'),
    '};',
    'const __cache=Object.create(null);',
    'function __require(id){',
    'const cached=__cache[id];',
    'if(cached)return cached.exports;',
    'const module={exports:{}};',
    '__cache[id]=module;',
    '__modules[id](module,module.exports,__require);',
    'return module.exports;',
    '}',
    'const __entry=__require("index.js");',
    `const ${uniqueExports.map((name) => `${name}=__entry.${name}`).join(',')};`,
    `export{${uniqueExports.join(',')}};`,
  ].join('\n');

  const min = minifyJs(bundle);
  if (/[\r\n]/.test(min)) throw new Error('JS output is not single-line');
  if (!min.includes('export{')) throw new Error('JS output lost its exports');
  if (/\s*import\s/.test(min)) throw new Error('JS bundle still contains import statements');

  // Classic, non-module build for the playground so it also works from file://
  // (Firefox/Chromium block ES modules under file:// with a CORS error).
  const classicLibrary = bundle.replace(/\nexport\{[^}]*\};?\s*$/, '');
  const playgroundSource = await readFile(path.join(ROOT, 'playground', 'playground.js'), 'utf8');
  const playgroundCode = playgroundSource.replace(
    /^import\s*\{[\s\S]*?\}\s*from\s*['"][^'"]+['"]\s*;?\s*/m,
    ''
  );
  if (/^\s*(?:import|export)\s/m.test(playgroundCode)) {
    throw new Error('Playground still contains an import/export statement');
  }
  const classicSource = `(() => {\n'use strict';\n${classicLibrary}\n${playgroundCode}\n})();\n`;
  const classicMin = minifyJs(classicSource);
  if (/[\r\n]/.test(classicMin)) throw new Error('Standalone JS output is not single-line');
  new Script(classicMin, { filename: 'wts-ui.playground.classic.js' });

  return {
    min,
    sourceBytes: Buffer.byteLength(bundle),
    bytes: Buffer.byteLength(min),
    classicMin,
    classicSourceBytes: Buffer.byteLength(classicSource),
    classicBytes: Buffer.byteLength(classicMin),
  };
}

async function validateBundle(file) {
  const url = `${pathToFileURL(file).href}?built=${Date.now()}`;
  const imported = await import(url);
  const required = ['toast', 'setWtsLocale', 'WtsAutocomplete', 'WtsCalendar', 'WtsCommandPalette'];
  for (const name of required) {
    if (!(name in imported)) throw new Error(`Bundle validation failed: missing export ${name}`);
  }
  if (typeof imported.setWtsLocale('en-US') !== 'string') {
    throw new Error('Bundle validation failed: setWtsLocale not callable');
  }
}

async function main() {
  await mkdir(DIST, { recursive: true });
  const css = await buildCss();
  const js = await buildJs();

  const cssFile = path.join(DIST, 'wts-ui.min.css');
  const jsFile = path.join(DIST, 'wts-ui.min.js');
  await writeFile(cssFile, css.min, 'utf8');
  await writeFile(jsFile, js.min, 'utf8');
  await validateBundle(jsFile);

  const standaloneFile =
    outFlag >= 0 && process.argv[outFlag + 1]
      ? path.join(DIST, 'wts-ui.playground.js')
      : path.join(ROOT, 'playground', 'standalone.js');
  await writeFile(standaloneFile, js.classicMin, 'utf8');

  const cssGzip = gzipSync(css.min).length;
  const jsGzip = gzipSync(js.min).length;
  console.log(`CSS ${formatKb(css.sourceBytes)} -> ${formatKb(css.bytes)}  (gzip ${formatKb(cssGzip)})  ${path.relative(ROOT, cssFile) || cssFile}`);
  console.log(`JS  ${formatKb(js.sourceBytes)} -> ${formatKb(js.bytes)}  (gzip ${formatKb(jsGzip)})  ${path.relative(ROOT, jsFile) || jsFile}`);
  console.log(`Playground ${formatKb(js.classicSourceBytes)} -> ${formatKb(js.classicBytes)}  ${path.relative(ROOT, standaloneFile) || standaloneFile}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
