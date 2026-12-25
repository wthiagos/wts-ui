import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  WTS_LOCALES,
  normalizeLocale,
  resolveLocale,
  getStrings,
  translate,
  setWtsLocale,
} from '../src/i18n.js';

test('normalizeLocale recognizes pt-BR and en-US variants', () => {
  assert.deepEqual(WTS_LOCALES, ['pt-BR', 'en-US']);
  assert.equal(normalizeLocale('pt-BR'), 'pt-BR');
  assert.equal(normalizeLocale('pt'), 'pt-BR');
  assert.equal(normalizeLocale('pt_br'), 'pt-BR');
  assert.equal(normalizeLocale('en-US'), 'en-US');
  assert.equal(normalizeLocale('EN'), 'en-US');
  assert.equal(normalizeLocale('fr-FR'), null);
  assert.equal(normalizeLocale(undefined), null);
});

test('locale resolution handles explicit locales and fallback order', () => {
  assert.equal(resolveLocale('en-US'), 'en-US');
  assert.equal(resolveLocale('pt-BR'), 'pt-BR');
  const navFallback = normalizeLocale(globalThis.navigator?.language) ?? 'pt-BR';
  assert.equal(resolveLocale('xx-XX'), navFallback);
  assert.match(resolveLocale(undefined), /^(pt-BR|en-US)$/);
});

test('pt-BR and en-US strings cover every component default', () => {
  const keys = [
    'toast.dismiss',
    'sidebar.close',
    'fab.label',
    'carousel.prev',
    'carousel.next',
    'command.placeholder',
    'command.empty',
    'otp.label',
    'otp.digit',
    'dropzone.label',
    'dropzone.input',
    'calendar.label',
    'calendar.prev',
    'calendar.next',
    'sortable.handle',
    'autocomplete.label',
    'autocomplete.empty',
    'copy.label',
    'copy.copied',
    'infinite.loading',
    'calendar.month',
    'calendar.year',
    'calendar.monthDialog',
    'calendar.yearDialog',
    'calendar.close',
    'calendar.prevYears',
    'calendar.nextYears',
    'calendar.clear',
    'calendar.marked',
    'lightbox.title',
    'lightbox.close',
    'pie.label',
    'collapse.default',
    'color.label',
    'color.area',
    'color.hue',
    'color.hex',
    'color.presets',
    'color.close',
    'datePicker.label',
    'datePicker.placeholder',
    'datePicker.clear',
    'hourPicker.label',
    'hourPicker.placeholder',
    'hourPicker.clear',
    'picker.today',
    'picker.clear',
    'picker.close',
    'select.label',
    'select.placeholder',
    'select.empty',
  ];
  for (const key of keys) {
    assert.ok(getStrings('pt-BR')[key], `pt-BR has ${key}`);
    assert.ok(getStrings('en-US')[key], `en-US has ${key}`);
    assert.notEqual(getStrings('pt-BR')[key], getStrings('en-US')[key], `${key} differs`);
  }
  assert.equal(getStrings('pt-BR')['otp.label'], 'Código de verificação');
  assert.equal(getStrings('en-US')['otp.label'], 'Verification code');
  assert.equal(getStrings('pt-BR')['carousel.next'], 'Próximo');
  assert.equal(getStrings('en-US')['carousel.next'], 'Next');
});

test('translate interpolates named placeholders per locale', () => {
  assert.equal(
    translate('pt-BR', 'otp.digit', { label: 'Código', index: 2, total: 6 }),
    'Código — dígito 2 de 6'
  );
  assert.equal(
    translate('en-US', 'otp.digit', { label: 'Code', index: 2, total: 6 }),
    'Code — digit 2 of 6'
  );
  assert.equal(
    translate('en-US', 'carousel.slide', { label: 'Highlights', index: 1, total: 3 }),
    'Highlights — 1/3'
  );
  assert.equal(translate('pt-BR', 'missing.key'), 'missing.key');
});

test('setWtsLocale returns the normalized locale without a DOM', () => {
  assert.equal(setWtsLocale('en-US'), 'en-US');
  assert.equal(setWtsLocale('pt'), 'pt-BR');
  assert.equal(setWtsLocale('unknown'), 'pt-BR');
});
