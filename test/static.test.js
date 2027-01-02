import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, mkdtemp, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

test('package.json exposes existing source files and has no runtime dependencies', async () => {
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.private, true);
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.dependencies, undefined);
  assert.deepEqual(Object.keys(pkg.devDependencies ?? {}), ['@playwright/test']);
  assert.match(pkg.devDependencies['@playwright/test'], /^\d+\.\d+\.\d+$/);
  assert.ok(pkg.exports['.']);
  for (const [key, target] of Object.entries(pkg.exports)) {
    const file = path.resolve(ROOT, target);
    await access(file);
    assert.ok(file.startsWith(ROOT), `${key} stays inside repo`);
  }
});

test('source and playground avoid inline styles, inline handlers and external URLs', async () => {
  const fontsDir = path.join(ROOT, 'src', 'fonts') + path.sep;
  const files = [
    ...(await walk(path.join(ROOT, 'src'))),
    ...(await walk(path.join(ROOT, 'playground'))),
  ].filter((file) => !file.startsWith(fontsDir));

  const inlineStyleAttr = /\sstyle\s*=/i;
  const inlineHandler = /\son[a-z]+\s*=/i;
  const styleTag = /<style\b/i;
  const setStyleAttr = /setAttribute\(\s*['"]style['"]/i;
  const externalUrl = /https?:\/\/(?!www\.w3\.org\/2000\/svg)/i;

  for (const file of files) {
    const text = await readFile(file, 'utf8');
    assert.equal(styleTag.test(text), false, `inline style tag in ${file}`);
    assert.equal(externalUrl.test(text), false, `external URL in ${file}`);
    if (/\.html?$/i.test(file)) {
      assert.equal(inlineStyleAttr.test(text), false, `inline style attribute in ${file}`);
      assert.equal(inlineHandler.test(text), false, `inline event handler in ${file}`);
    }
    if (/\.(js|mjs)$/i.test(file)) {
      assert.equal(setStyleAttr.test(text), false, `setAttribute style in ${file}`);
    }
  }
});

test('CSS files have balanced braces and tokens define the Dracula palette', async () => {
  const cssFiles = [
    ...(await walk(path.join(ROOT, 'src'))),
    ...(await walk(path.join(ROOT, 'playground'))),
  ].filter((file) => file.endsWith('.css'));

  for (const file of cssFiles) {
    const text = await readFile(file, 'utf8');
    const opens = (text.match(/{/g) ?? []).length;
    const closes = (text.match(/}/g) ?? []).length;
    assert.equal(opens, closes, `balanced braces in ${file}`);
  }

  const tokens = await readFile(path.join(ROOT, 'src', 'tokens.css'), 'utf8');
  for (const value of ['#282a36', '#f8f8f2', '#bd93f9', '#8be9fd', '#ff79c6', '#50fa7b']) {
    assert.ok(tokens.includes(value), `token palette includes ${value}`);
  }
  assert.match(tokens, /prefers-reduced-motion:\s*reduce/);
  assert.match(tokens, /@property\s+--wts-notch-x/);
  assert.match(tokens, /@font-face\s*\{[\s\S]*?Fira Code/);
  assert.ok(tokens.includes('./fonts/FiraCode-latin.woff2'));
  assert.ok(tokens.includes('--wts-font-features'));
});

test('bundled Fira Code fonts and geometric shape mode are wired', async () => {
  for (const name of ['FiraCode-latin.woff2', 'FiraCode-latin-ext.woff2', 'OFL.txt']) {
    await access(path.join(ROOT, 'src', 'fonts', name));
  }
  const css = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  assert.ok(css.includes('.wts-switch-geo'), 'geometric switch variant exists');
  assert.ok(css.includes('--wts-poly-oct'), 'circle-to-polygon octagon geometry exists');
  assert.ok(css.includes(':root:not([data-wts-shape="rounded"])'), 'geometric mode is the default');
  assert.match(css, /wts-ring-btn::before[\s\S]*?conic-gradient/, 'ring button gets a polygon conic gauge');
  assert.match(css, /wts-fab-action::before[\s\S]*?--wts-poly-oct/, 'FAB action polygon face keeps label unclipped');
  assert.match(css, /\.wts-select-panel\s*\{[\s\S]*?gap:\s*4px/, 'select options have spacing');
  assert.match(css, /\.wts-float-field\.is-invalid\s*>\s*\.wts-float-label/, 'invalid label turns danger');
  assert.match(css, /wts-dock[\s\S]*?radial-gradient[\s\S]*?--wts-notch-width/, 'dock accent lip follows notch');
  const html = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  for (const marker of [
    'demo-shape-toggle',
    'wts-switch-geo',
    'data-sidebar-side="left"',
    'data-sidebar-side="right"',
    'demo-ligatures',
  ]) {
    assert.ok(html.includes(marker), `playground includes ${marker}`);
  }
  const script = await readFile(path.join(ROOT, 'playground', 'playground.js'), 'utf8');
  assert.ok(script.includes('applyShape'));
  assert.ok(script.includes("data-wts-shape"));
  const serve = await readFile(path.join(ROOT, 'scripts', 'serve.mjs'), 'utf8');
  assert.ok(serve.includes("'.woff2': 'font/woff2'"));
  const playgroundCss = await readFile(path.join(ROOT, 'playground', 'playground.css'), 'utf8');
  assert.match(
    playgroundCss,
    /:root:not\(\[data-wts-shape="rounded"\]\)\s+\.demo-theme-btn[\s\S]*?clip-path:\s*polygon/,
    'theme swatches become polygons in geometric mode'
  );
});

test('animated controls and dock notch rules are present', async () => {
  const css = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  for (const marker of [
    '.wts-check-animated',
    '.wts-check-box',
    '.wts-check-input:checked + .wts-check-box::after',
    '.wts-toast:nth-last-child(2)',
    '.wts-ripple',
    '.wts-fab-trigger',
    '--wts-notch-x',
    'radial-gradient',
    '.wts-autocomplete-option',
  ]) {
    assert.ok(css.includes(marker), `components.css includes ${marker}`);
  }
  const dock = await readFile(path.join(ROOT, 'src', 'components', 'dock.js'), 'utf8');
  assert.ok(dock.includes('--wts-notch-x'));
  const sortable = await readFile(path.join(ROOT, 'src', 'components', 'sortable.js'), 'utf8');
  assert.ok(sortable.includes('wts-sortable-flip'));
  const ripple = await readFile(path.join(ROOT, 'src', 'components', 'ripple.js'), 'utf8');
  assert.ok(ripple.includes('createRipple'));
  const motion = await readFile(path.join(ROOT, 'src', 'motion.css'), 'utf8');
  assert.ok(motion.includes('wts-autocomplete-in'));
  assert.ok(motion.includes('wts-picked-pop'));
  assert.ok(motion.includes('wts-toast-in'));
  assert.ok(motion.includes('wts-dialog-out'));
  assert.ok(motion.includes('wts-spin'));
});

test('new layout, form, overlay and data components are wired', async () => {
  const html = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  for (const marker of [
    'wts-grid',
    'wts-panel',
    'wts-input-group',
    'wts-form-adorn',
    'wts-accordion',
    'wts-collapse',
    'wts-avatar',
    'wts-btn-group',
    'wts-chip-row',
    'wts-popover',
    'wts-scrollspy',
    'wts-sidenav',
    'wts-list',
    'wts-pie-chart',
    'wts-color-picker',
    'wts-date-picker',
    'wts-hour-picker',
    'demo-popover',
    'demo-sidenav',
    'demo-select',
    'demo-color',
    'demo-date-picker',
    'demo-hour-picker',
  ]) {
    assert.ok(html.includes(marker), `playground includes ${marker}`);
  }
  assert.ok(html.includes('<script src="./standalone.js"></script>'));
  assert.equal(/<script[^>]+type=["']module["'][^>]+playground\.js/.test(html), false);

  const css = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  for (const marker of [
    '.wts-grid',
    '.wts-grid-2',
    '.wts-panel',
    '.wts-input-group-addon',
    '.wts-form-adorn',
    '.wts-btn-group',
    '.wts-chip-row',
    '.wts-accordion',
    'wts-collapse',
    '.wts-avatar',
    '.wts-popover',
    '.wts-scrollspy',
    '.wts-sidenav',
    '.wts-list',
    '.wts-pie-chart',
    '.wts-calendar-dialog',
    '.wts-calendar-month-grid',
    '.wts-calendar-year-grid',
    '.wts-calendar-load',
    '.wts-color-popover',
    '.wts-picker-panel',
    '.wts-hour-grid',
    '.wts-color-trigger',
  ]) {
    assert.ok(css.includes(marker), `components.css includes ${marker}`);
  }
  const script = await readFile(path.join(ROOT, 'playground', 'playground.js'), 'utf8');
  const geoHtml = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  const geoCss = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  assert.ok(geoHtml.includes('wts-chart-line-geo'), 'chart includes straight geometric line');
  assert.ok(geoCss.includes('.wts-chart-line-geo'), 'chart geometry CSS exists');
  assert.ok(geoCss.includes('calc(var(--wts-geo-cut) + 2px)'), 'geometric clip bleed prevents Firefox border clipping');
  assert.ok(geoCss.includes('rx: 0px'), 'chart bars become square-edged in geometric mode');
  assert.ok(script.includes('pieSegments'));
  assert.ok(script.includes('wts-chip-remove'));
  const calendar = await readFile(path.join(ROOT, 'src', 'components', 'calendar.js'), 'utf8');
  assert.ok(calendar.includes('_openPicker'));
  assert.ok(calendar.includes('_loadPreviousYears'));
  assert.ok(calendar.includes('_loadNextYears'));
  assert.ok(calendar.includes('data-wts-calendar-picker'));
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  for (const key of ['./accordion', './collapse', './sidenav', './popover', './scrollspy', './pie-chart', './color-picker', './picker']) {
    assert.ok(key in pkg.exports, `package exports ${key}`);
  }
});

test('toast accents and accordion animations are wired', async () => {
  const css = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  assert.match(css, /--wts-toast-border:/, 'toasts expose a per-type border token');
  assert.match(css, /--wts-shape-border:\s*var\(--wts-toast-border\)/, 'toast corner accents follow the toast border color');
  assert.match(css, /\.wts-toast-close::before,[\s\S]*?\.wts-toast-close::after/, 'toast close glyph is centered with pseudo bars');
  assert.ok(css.includes('.wts-accordion-content'), 'accordion content wrapper clips the height animation');
  assert.match(css, /\.wts-accordion-item\.is-closing/, 'accordion chevron closes immediately during exit animation');
  assert.match(css, /\.wts-collapse-clip\s*\{[\s\S]*?overflow:\s*hidden/, 'collapse clip wrapper clips the height animation');
  const accordion = await readFile(path.join(ROOT, 'src', 'components', 'accordion.js'), 'utf8');
  assert.ok(accordion.includes('enhanceAccordions'));
  assert.ok(accordion.includes('.animate('));
  assert.ok(accordion.includes('prefers-reduced-motion'));
  const collapse = await readFile(path.join(ROOT, 'src', 'components', 'collapse.js'), 'utf8');
  assert.ok(collapse.includes('panel.animate('));
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  assert.ok('./accordion' in pkg.exports);
});

test('lightbox, stat cards and marked calendar are wired', async () => {
  const css = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  for (const marker of ['.wts-lightbox', '.wts-stats', '.wts-stat', '.wts-calendar-day.is-marked']) {
    assert.ok(css.includes(marker), `components.css includes ${marker}`);
  }
  assert.match(
    css,
    /\.wts-stats-ledger\s*\{[\s\S]*?grid-template-columns:\s*repeat\(auto-fit, minmax\(min\(120px, 100%\), 1fr\)\)/,
    'stat ledger wraps responsively inside narrow cards instead of clipping values'
  );
  assert.match(css, /\.wts-stats-ledger::before,\s*:root:not\(\[data-wts-shape="rounded"\]\) \.wts-stats-ledger::after/, 'stat ledger corner borders paint above its cells');
  assert.match(css, /\.wts-table-wrap::before,\s*:root:not\(\[data-wts-shape="rounded"\]\) \.wts-table-wrap::after/, 'table wrap corner borders paint above its header cells');
  const html = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  for (const marker of ['data-wts-lightbox', 'wts-stats', 'marked="2026-12-02']) {
    assert.ok(html.includes(marker), `playground includes ${marker}`);
  }
  const script = await readFile(path.join(ROOT, 'playground', 'playground.js'), 'utf8');
  assert.ok(script.includes('lightbox.demoTitle'));
  const lightbox = await readFile(path.join(ROOT, 'src', 'components', 'lightbox.js'), 'utf8');
  assert.ok(lightbox.includes('openLightbox'));
  assert.ok(lightbox.includes('data-wts-lightbox'));
  assert.ok(lightbox.includes("body.classList.add('has-side')"), 'side panels toggle the horizontal lightbox layout');
  await access(path.join(ROOT, 'playground', 'lightbox-sample.svg'));
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  for (const key of ['./lightbox', './numeric-input']) {
    assert.ok(key in pkg.exports, `package exports ${key}`);
  }
});

test('carousel layout and hover borders are wired', async () => {
  const css = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  assert.match(css, /\.wts-carousel-stage\s*\{[\s\S]*?display:\s*flex/, 'carousel content sits in a flex stage');
  assert.match(css, /\.wts-carousel-viewport\s*\{[\s\S]*?flex:\s*1 1 auto/, 'viewport expands between carousel buttons');
  assert.match(css, /\.wts-carousel-btn\[disabled\]\s*\{[\s\S]*?display:\s*none/, 'disabled carousel controls hide');
  assert.doesNotMatch(css, /\.wts-carousel-btn\s*\{[^}]*position:\s*absolute/, 'carousel buttons no longer overlay slides');
  assert.match(css, /\.wts-btn:hover\s*\{[\s\S]*?border-color:\s*var\(--wts-accent\)/, 'buttons use accent hover border instead of white');
  const carousel = await readFile(path.join(ROOT, 'src', 'components', 'carousel.js'), 'utf8');
  assert.ok(carousel.includes('wts-carousel-stage'));
  assert.ok(carousel.includes('stage.append(prev, viewport, next)'));
  assert.ok(carousel.includes('scrollLeft <= 4'));
  const playgroundCss = await readFile(path.join(ROOT, 'playground', 'playground.css'), 'utf8');
  assert.match(playgroundCss, /\.demo-locale::before,\s*[\s\S]*?\.demo-locale::after/, 'locale switch paints geometric corner borders');
});

test('geometric corner accents align to clipped edges', async () => {
  const css = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  assert.match(css, /background-size:\s*var\(--wts-geo-cut, 6px\) var\(--wts-geo-cut, 6px\);[\s\S]*?background-origin:\s*border-box;/, 'cut-corner controls align corner accents to the border box');
  assert.match(css, /background-size:\s*30% 30%;[\s\S]*?background-origin:\s*border-box;/, 'octagon controls align all four corner accents to the border box');
  assert.match(css, /\.wts-table-wrap\s*\{[\s\S]*?padding:\s*1px;[\s\S]*?border-width:\s*0;/, 'table wraps paint their border inside the scroll box');
  assert.match(css, /\.wts-table-wrap::before\s*\{[\s\S]*?top:\s*0;[\s\S]*?left:\s*0;/, 'table corner accents do not overflow the scroll box');
  assert.match(css, /\.wts-chart-dot\s*\{[\s\S]*?clip-path:\s*none;/, 'chart dots use polygon markup instead of CSS clipping');
  const html = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  assert.match(html, /<polygon class="wts-chart-dot"/, 'playground chart dots are polygons');
  assert.doesNotMatch(html, /<circle class="wts-chart-dot"/, 'playground chart dots are not circles');
});

test('playground fixed sidenav groups every card anchor', async () => {
  const html = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  const navMatch = html.match(/<nav class="wts-sidenav demo-page-sidenav"[\s\S]*?<\/nav>/);
  assert.ok(navMatch, 'playground has a fixed sidenav');
  const nav = navMatch[0];
  assert.ok(nav.includes('data-wts-scrollspy'), 'fixed sidenav uses the scrollspy attribute');
  for (const marker of ['pagenav.start', 'pagenav.forms', 'pagenav.data', 'pagenav.navig', 'pagenav.content', 'pagenav.motion']) {
    assert.ok(nav.includes(marker), `sidenav group ${marker} exists`);
  }
  const hrefs = [...nav.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  assert.ok(hrefs.length >= 40, 'sidenav links every component card');
  const missing = hrefs.filter((id) => !html.includes(`id="${id}"`));
  assert.deepEqual(missing, [], 'every sidenav anchor target exists');
  const css = await readFile(path.join(ROOT, 'playground', 'playground.css'), 'utf8');
  assert.match(css, /\.demo-page\s*\{[\s\S]*?padding-left:\s*var\(--wts-sidenav-width/, 'desktop content clears the fixed sidenav');
  const script = await readFile(path.join(ROOT, 'playground', 'playground.js'), 'utf8');
  for (const locale of ["'pagenav.aria'", "'pagenav.forms'", "'pagenav.data'", "'pagenav.motion'"]) {
    assert.ok(script.includes(locale), `playground i18n includes ${locale}`);
  }
  const scrollspy = await readFile(path.join(ROOT, 'src', 'components', 'scrollspy.js'), 'utf8');
  assert.ok(scrollspy.includes('data-wts-scrollspy'), 'scrollspy supports non-list containers');
});

test('playground covers extras and form/loader states', async () => {
  const html = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  for (const marker of [
    'wts-switch',
    'wts-progress',
    'wts-progress-dots',
    'wts-breadcrumb',
    'wts-tabs',
    'wts-tabs-line',
    'wts-range',
    'wts-color',
    'wts-quantity',
    'wts-weather',
    'wts-card-glass',
    'wts-code',
    'wts-skeleton',
    'wts-ring-btn',
    'wts-infinite-scroll',
    'data-wts-copy',
    'data-tip-pos="left"',
    'type="password"',
    'type="email"',
    'readonly',
    'aria-invalid="true"',
    'wts-btn-rounded',
    'wts-btn-sharp',
    'wts-btn-soft',
    'wts-btn-outline',
    'wts-badge-dot',
    'demo-save-state',
    'demo-lazy-btn',
    'wts-article',
    'wts-prose',
    'wts-geo-ribbon',
    'wts-btn-geo',
    'wts-geo-field',
    'demo-select',
    'data-set-theme="ubuntu"',
    'data-wts-theme="dracula"',
  ]) {
    assert.ok(html.includes(marker), `playground includes ${marker}`);
  }
  const css = await readFile(path.join(ROOT, 'src', 'components.css'), 'utf8');
  for (const marker of [
    '.wts-switch',
    'progress.wts-progress',
    '.wts-breadcrumb',
    '.wts-range',
    '.wts-color-field',
    '.wts-tabs',
    '.wts-quantity',
    '.wts-weather',
    '.wts-ring-btn',
    '.wts-card-glass',
    '.wts-code',
    '.wts-skeleton',
    'wts-infinite-scroll',
    '.wts-tooltip',
    'wts-select',
    '.wts-select-panel',
    '.wts-article',
    '.wts-prose',
    '.wts-btn-geo',
    '.wts-geo-ribbon',
  ]) {
    assert.ok(css.includes(marker), `components.css includes ${marker}`);
  }
  const themes = await readFile(path.join(ROOT, 'src', 'themes.css'), 'utf8');
  for (const theme of ['dark', 'light', 'ubuntu']) {
    assert.ok(themes.includes(`[data-wts-theme="${theme}"]`), `theme ${theme} exists`);
  }
});

test('playground showcases all custom elements and scripts', async () => {
  const html = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  const script = await readFile(path.join(ROOT, 'playground', 'playground.js'), 'utf8');
  for (const tag of [
    'wts-topbar',
    'wts-dock',
    'wts-fab',
    'wts-sidebar',
    'wts-command-palette',
    'wts-autocomplete',
    'wts-otp',
    'wts-number-flow',
    'wts-calendar',
    'wts-dropzone',
    'wts-sortable',
    'wts-carousel',
  ]) {
    assert.ok(html.includes(tag), `playground includes ${tag}`);
  }
  for (const marker of ['wts-page-enter', 'wts-stagger', 'wts-chart-bar', 'wts-table']) {
    assert.ok(html.includes(marker), `playground includes ${marker}`);
  }
  assert.ok(html.includes('../src/wts-ui.css'));
  assert.ok(html.includes('Content-Security-Policy'));
  assert.ok(html.includes('data-set-locale="pt-BR"'));
  assert.ok(html.includes('data-set-locale="en-US"'));
  assert.ok(html.includes('wts-float-field'));
  assert.ok(html.includes('<wts-autocomplete'));
  assert.ok(html.includes('wts-check-animated'));
  assert.ok(html.includes('demo-toast-stack'));
  assert.ok(script.includes('../src/index.js'));
  assert.ok(script.includes('prepareChart'));
  assert.ok(script.includes('palette.items'));
  assert.ok(script.includes("'en-US'"));
  assert.ok(script.includes('setWtsLocale'));
});

test('serve script sends strict security headers and the playground uses a strict CSP', async () => {
  const serve = await readFile(path.join(ROOT, 'scripts', 'serve.mjs'), 'utf8');
  assert.match(serve, /Location: '\/playground\/'/);
  assert.match(serve, /Content-Security-Policy/);
  assert.match(serve, /frame-ancestors 'none'/);
  assert.match(serve, /X-Content-Type-Options/);
  const html = await readFile(path.join(ROOT, 'playground', 'index.html'), 'utf8');
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, /style-src 'self'/);
  assert.match(html, /script-src 'self'/);
  assert.doesNotMatch(html, /unsafe-inline/);
});

test('source avoids HTML sinks blocked by Trusted Types', async () => {
  const files = (await walk(path.join(ROOT, 'src'))).filter((file) => file.endsWith('.js'));
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const relative = path.relative(ROOT, file);
    assert.doesNotMatch(
      source,
      /\b(?:innerHTML|outerHTML)\b|insertAdjacentHTML/,
      `${relative} uses an HTML sink blocked by Trusted Types`
    );
  }
});

test('sync script copies the source tree into a target directory', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'wts-ui-sync-'));
  try {
    execFileSync(process.execPath, ['scripts/sync.mjs', dir], { cwd: ROOT, stdio: 'pipe' });
    const html = await access(path.join(dir, 'wts-ui.css'));
    assert.equal(html, undefined);
    await access(path.join(dir, 'components', 'toast.js'));
    await access(path.join(dir, 'components', 'autocomplete.js'));
    await access(path.join(dir, 'index.js'));
    await access(path.join(dir, 'register.js'));
    await access(path.join(dir, 'fonts', 'FiraCode-latin.woff2'));
    await access(path.join(dir, 'fonts', 'OFL.txt'));
    await access(path.join(dir, 'wts-ui.min.css'));
    await access(path.join(dir, 'wts-ui.min.js'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('build script emits single-line minified CSS and a runnable single-line JS bundle', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'wts-ui-build-'));
  try {
    execFileSync(process.execPath, ['scripts/build.mjs', '--out', dir], {
      cwd: ROOT,
      stdio: 'pipe',
    });
    const css = await readFile(path.join(dir, 'wts-ui.min.css'), 'utf8');
    const js = await readFile(path.join(dir, 'wts-ui.min.js'), 'utf8');
    const classic = await readFile(path.join(dir, 'wts-ui.playground.js'), 'utf8');
    assert.equal(/[\r\n]/.test(css), false, 'CSS is single-line');
    assert.equal(/[\r\n]/.test(js), false, 'JS is single-line');
    assert.equal(/[\r\n]/.test(classic), false, 'Classic playground bundle is single-line');
    assert.equal(/\/\*/.test(css), false, 'CSS comments removed');
    assert.equal(
      css.includes(':root:not([data-wts-shape="rounded"]):is('),
      false,
      'minifier must preserve descendant combinator spaces before :is()'
    );
    assert.ok(
      css.includes(':root:not([data-wts-shape="rounded"]) :is('),
      'minified CSS keeps descendant geometric selectors'
    );
    assert.ok(css.includes('dialog.wts-lightbox'), 'minified CSS includes lightbox rules');
    assert.ok(css.includes('.wts-calendar-day.is-marked'), 'minified CSS includes marked calendar day rules');
    assert.ok(css.includes('.wts-float-field'), 'CSS includes floating field');
    assert.ok(css.includes('.wts-autocomplete-panel'), 'CSS includes autocomplete');
    assert.ok(js.includes('wts-autocomplete'), 'JS bundle registers autocomplete');
    const vm = await import('node:vm');
    new vm.Script(classic, { filename: 'wts-ui.playground.js' });

    const mod = await import(`${pathToFileURL(path.join(dir, 'wts-ui.min.js')).href}?t=${Date.now()}`);
    for (const name of ['toast', 'setWtsLocale', 'WtsAutocomplete', 'WtsCalendar', 'WtsCommandPalette', 'WtsOtpInput', 'enhanceDocks', 'openLightbox', 'sanitizeNumericInput', 'parseMarkedDates']) {
      assert.ok(name in mod, `bundle exports ${name}`);
    }
    assert.equal(mod.WTS_LOCALES.includes('pt-BR'), true);
    assert.equal(mod.WTS_LOCALES.includes('en-US'), true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
