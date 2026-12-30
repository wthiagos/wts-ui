import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { attachPanelTapGuard, TAP_GUARD_THRESHOLD } from '../src/components/tap-guard.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

class FakePanel {
  constructor() {
    this.listeners = [];
    this.children = new Set();
  }

  addEventListener(type, handler, capture = false) {
    this.listeners.push({ type, handler, capture: capture === true });
  }

  removeEventListener(type, handler, capture = false) {
    const wantCapture = capture === true;
    this.listeners = this.listeners.filter(
      (entry) => !(entry.type === type && entry.handler === handler && entry.capture === wantCapture)
    );
  }

  contains(node) {
    return node === this || this.children.has(node);
  }

  dispatch(type, event) {
    for (const entry of [...this.listeners]) {
      if (entry.type === type) entry.handler(event);
    }
  }

  hasCapture(type) {
    return this.listeners.some((entry) => entry.type === type && entry.capture);
  }
}

function makeOption(index, selector) {
  return {
    dataset: { index: String(index) },
    closest(candidate) {
      return candidate === selector ? this : null;
    },
  };
}

function setup() {
  const selector = '.wts-select-option';
  const panel = new FakePanel();
  const option = makeOption(0, selector);
  const other = makeOption(1, selector);
  panel.children.add(option);
  panel.children.add(other);
  const taps = [];
  const detach = attachPanelTapGuard(panel, {
    optionSelector: selector,
    onTap: (el, event) => taps.push({ el, event }),
  });
  return { panel, option, other, taps, detach, selector };
}

const down = (target, x = 0, y = 0) => ({ target, clientX: x, clientY: y });
const move = (x, y) => ({ clientX: x, clientY: y });
const click = (target) => ({ target });

test('tap without drag selects on click', () => {
  const { panel, option, taps } = setup();
  panel.dispatch('pointerdown', down(option, 10, 10));
  panel.dispatch('pointerup', {});
  const event = click(option);
  panel.dispatch('click', event);
  assert.equal(taps.length, 1);
  assert.equal(taps[0].el, option);
  assert.equal(taps[0].event, event);
  assert.equal(TAP_GUARD_THRESHOLD, 8);
});

test('movement within threshold still selects on click', () => {
  const { panel, option, taps } = setup();
  panel.dispatch('pointerdown', down(option, 10, 10));
  panel.dispatch('pointermove', move(16, 14)); // 7.2px
  panel.dispatch('pointerup', {});
  panel.dispatch('click', click(option));
  assert.equal(taps.length, 1);
});

test('drag beyond 8px suppresses the click and resets for the next tap', () => {
  const { panel, option, other, taps } = setup();
  panel.dispatch('pointerdown', down(option, 10, 10));
  panel.dispatch('pointermove', move(19, 10)); // 9px
  panel.dispatch('pointerup', {});
  panel.dispatch('click', click(option));
  assert.equal(taps.length, 0);

  panel.dispatch('pointerdown', down(other, 10, 10));
  panel.dispatch('pointerup', {});
  panel.dispatch('click', click(other));
  assert.equal(taps.length, 1);
  assert.equal(taps[0].el, other);
});

test('pointercancel suppresses the click', () => {
  const { panel, option, taps } = setup();
  panel.dispatch('pointerdown', down(option, 10, 10));
  panel.dispatch('pointercancel', {});
  panel.dispatch('pointerup', {});
  panel.dispatch('click', click(option));
  assert.equal(taps.length, 0);
});

test('scroll during press suppresses the click and listens in capture phase', () => {
  const { panel, option, taps } = setup();
  assert.equal(panel.hasCapture('scroll'), true);
  panel.dispatch('pointerdown', down(option, 10, 10));
  panel.dispatch('scroll', {});
  panel.dispatch('pointerup', {});
  panel.dispatch('click', click(option));
  assert.equal(taps.length, 0);
});

test('clicks outside options and after detach are ignored', () => {
  const { panel, option, taps, detach, selector } = setup();
  const outside = { closest: () => null };
  panel.dispatch('pointerdown', down(outside, 0, 0));
  panel.dispatch('click', click(outside));
  assert.equal(taps.length, 0);

  const foreign = makeOption(0, selector);
  panel.dispatch('pointerdown', down(foreign, 0, 0));
  panel.dispatch('pointerup', {});
  panel.dispatch('click', click(foreign));
  assert.equal(taps.length, 0);

  detach();
  panel.dispatch('pointerdown', down(option, 0, 0));
  panel.dispatch('pointerup', {});
  panel.dispatch('click', click(option));
  assert.equal(taps.length, 0);
  assert.equal(panel.listeners.length, 0);
});

test('reset clears pending suppressed click state', () => {
  const { panel, option, taps, detach } = setup();
  panel.dispatch('pointerdown', down(option, 0, 0));
  panel.dispatch('pointercancel', {});
  detach.reset();
  panel.dispatch('click', click(option));
  assert.equal(taps.length, 1);
});

test('autocomplete and select use the shared tap guard without pointerdown selection', async () => {
  const [autocomplete, select] = await Promise.all([
    readFile(path.join(ROOT, 'src', 'components', 'autocomplete.js'), 'utf8'),
    readFile(path.join(ROOT, 'src', 'components', 'select.js'), 'utf8'),
  ]);
  for (const [name, source] of [
    ['autocomplete.js', autocomplete],
    ['select.js', select],
  ]) {
    assert.match(source, /import \{ attachPanelTapGuard \} from '\.\/tap-guard\.js'/, `${name} imports helper`);
    assert.match(source, /attachPanelTapGuard\(/, `${name} attaches helper`);
  }
  assert.doesNotMatch(autocomplete, /_onPanelPointerDown|_pointerPicked|preventDefault\(\);\s*\n\s*const index/);
  assert.doesNotMatch(autocomplete, /panel\.addEventListener\('pointerdown'/);
  assert.doesNotMatch(select, /_pointerPress|_suppressOptionClick/);
});

test('tap guard is importable without DOM globals', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  assert.equal(typeof attachPanelTapGuard, 'function');
});
