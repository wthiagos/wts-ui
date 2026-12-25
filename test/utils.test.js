import { test } from 'node:test';
import assert from 'node:assert/strict';

import { formatNumber } from '../src/components/number-flow.js';
import { sanitizeOtp } from '../src/components/otp-input.js';
import {
  WtsCalendar,
  toIsoDate,
  parseIsoDate,
  buildMonthMatrix,
  parseMarkedDates,
  parseViewMonth,
} from '../src/components/calendar.js';
import { sanitizeNumericInput } from '../src/components/numeric-input.js';
import { openLightbox, closeLightbox, enhanceLightboxes } from '../src/components/lightbox.js';
import { filterCommandItems } from '../src/components/command-palette.js';
import { formatBytes } from '../src/components/dropzone.js';
import { compareCells } from '../src/components/table.js';
import { getRippleGeometry } from '../src/components/ripple.js';
import { computeTooltipPosition } from '../src/components/tooltip.js';
import { stepQuantity } from '../src/components/quantity.js';
import { normalizeTheme, setWtsTheme, getWtsTheme, WTS_THEMES } from '../src/theme.js';
import {
  normalizeAutocompleteText,
  normalizeAutocompleteItems,
  filterAutocompleteItems,
} from '../src/components/autocomplete.js';
import {
  normalizePieSegments,
  pieSlicePath,
} from '../src/components/pie-chart.js';
import {
  normalizeHexColor,
  hexToRgb,
  rgbToHsv,
  hsvToHex,
  rgbToHex,
} from '../src/components/color-picker.js';
import {
  normalizeHourValue,
  formatPickerDate,
} from '../src/components/picker.js';

test('formatNumber formats decimal and currency values and tolerates bad input', () => {
  assert.equal(formatNumber(1234.5, { locale: 'pt-BR' }), '1.234,5');
  assert.match(
    formatNumber(50317, {
      format: 'currency',
      currency: 'BRL',
      locale: 'pt-BR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    /50\.317,00/
  );
  assert.equal(formatNumber('not-a-number'), 'not-a-number');
});

test('sanitizeOtp strips non-digits and truncates to length', () => {
  assert.equal(sanitizeOtp('12a34-56', 6), '123456');
  assert.equal(sanitizeOtp('12345678', 6), '123456');
  assert.equal(sanitizeOtp(null, 4), '');
  assert.equal(sanitizeOtp('9 8 7', 2), '98');
});

test('calendar ISO helpers round-trip Temporal.PlainDate and reject invalid dates', () => {
  const date = Temporal.PlainDate.from('2026-12-24');
  assert.equal(toIsoDate(date), '2026-12-24');
  const parsed = parseIsoDate('2026-12-24');
  assert.ok(parsed instanceof Temporal.PlainDate);
  assert.equal(parsed.equals(date), true);
  assert.equal(parsed.year, 2026);
  assert.equal(parsed.month, 12);
  assert.equal(parsed.day, 24);
  assert.equal(parseIsoDate('2026-02-30'), null);
  assert.equal(parseIsoDate('24/12/2026'), null);
  assert.equal(parseIsoDate(''), null);
  assert.equal(parseIsoDate('2026-12-24T10:00:00Z'), null);
  assert.equal(toIsoDate(null), '');
  assert.equal(toIsoDate('invalid'), '');
});

test('buildMonthMatrix returns full weeks with Temporal.PlainDate cells and blanks', () => {
  const weeks = buildMonthMatrix(2026, 12, 0); // December 2026, Sunday first
  assert.ok(weeks.length >= 4);
  for (const week of weeks) assert.equal(week.length, 7);
  const days = weeks.flat().filter(Boolean);
  assert.equal(days.length, 31);
  assert.ok(days[0] instanceof Temporal.PlainDate);
  assert.equal(toIsoDate(days[0]), '2026-12-01');
  assert.equal(toIsoDate(days[days.length - 1]), '2026-12-31');
  assert.equal(weeks[0][0], null);
  assert.equal(weeks[0][1], null);
  assert.equal(weeks[0][2].day, 1);

  const mondayFirst = buildMonthMatrix(2026, 12, 1);
  assert.equal(mondayFirst[0][0], null);
  assert.equal(mondayFirst[0][1].day, 1);
});

test('parseViewMonth validates YYYY-MM view values', () => {
  assert.deepEqual(parseViewMonth('2026-12'), { year: 2026, month: 12 });
  assert.equal(parseViewMonth('2026-13'), null);
  assert.equal(parseViewMonth('2026-1'), null);
  assert.equal(parseViewMonth(''), null);
});

test('parseMarkedDates accepts comma, whitespace, array and Set input', () => {
  assert.deepEqual([...parseMarkedDates('2026-12-02, 2026-12-10 2026-02-30')], [
    '2026-12-02',
    '2026-12-10',
  ]);
  assert.deepEqual([...parseMarkedDates(['2026-01-01', '', null])], ['2026-01-01']);
  assert.deepEqual([...parseMarkedDates(new Set(['2026-05-05']))], ['2026-05-05']);
  assert.deepEqual([...parseMarkedDates('')], []);
});

test('WtsCalendar markedDates property survives the pre-connect state', () => {
  const calendar = new WtsCalendar();
  calendar.markedDates = ['2026-12-24', '2026-12-02', 'invalid'];
  assert.deepEqual(calendar.markedDates, ['2026-12-02', '2026-12-24']);
  assert.equal(calendar._markedFromProperty, true);
  assert.equal(new WtsCalendar().markedDates.length, 0);
});

test('sanitizeNumericInput enforces decimals and integer digit limits', () => {
  assert.equal(sanitizeNumericInput('12a34', 0, 3), '123');
  assert.equal(sanitizeNumericInput('1.2.3', 1), '1.2');
  assert.equal(sanitizeNumericInput('12,345', { decimals: 2, maxIntDigits: 2 }), '12,34');
  assert.equal(sanitizeNumericInput('12.9', 0), '129');
  assert.equal(sanitizeNumericInput('-12,5', { decimals: 1, allowNegative: true }), '-12,5');
  assert.equal(sanitizeNumericInput('-12,5', 1), '12,5');
  assert.equal(sanitizeNumericInput(null, 1), '');
});

test('lightbox helpers are import-safe outside the browser', () => {
  assert.equal(openLightbox({ src: './sample.png' }), null);
  assert.doesNotThrow(() => closeLightbox());
  assert.doesNotThrow(() => enhanceLightboxes());
});

test('filterCommandItems matches label, hint, group and multiple words', () => {
  const items = [
    { value: 'new-workout', label: 'Novo treino', hint: 'Criar sessão', group: 'Ações' },
    { value: 'history', label: 'Abrir histórico', hint: 'Sessões salvas', group: 'Navegação' },
    { value: 'settings', label: 'Configurações', hint: 'Preferências locais', group: 'Sistema' },
  ];
  assert.equal(filterCommandItems(items, '').length, 3);
  assert.deepEqual(
    filterCommandItems(items, 'treino').map((item) => item.value),
    ['new-workout']
  );
  assert.deepEqual(
    filterCommandItems(items, 'navegação histórico').map((item) => item.value),
    ['history']
  );
  assert.equal(filterCommandItems(items, 'inexistente').length, 0);
  assert.equal(filterCommandItems(null, 'x').length, 0);
});

test('formatBytes renders readable file sizes', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024), '1.0 KB');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(10 * 1024), '10 KB');
  assert.equal(formatBytes(1024 * 1024), '1.0 MB');
  assert.equal(formatBytes(-1), '');
});

test('compareCells sorts numeric and text values in both directions', () => {
  assert.ok(compareCells('9', '10', 'number', 'asc') < 0);
  assert.ok(compareCells('9', '10', 'number', 'desc') > 0);
  assert.ok(compareCells('Alpha', 'beta', 'text', 'asc') < 0);
  assert.ok(compareCells('10', '2', 'text', 'asc') > 0);
});

test('autocomplete normalizes accents, strings and object items', () => {
  assert.equal(normalizeAutocompleteText('  Tríceps  '), 'triceps');
  const items = normalizeAutocompleteItems([
    'Esteira',
    { value: 'supino', label: 'Supino reto', hint: 'Peito' },
    { value: 'remada' },
    null,
    { value: '', label: '' },
  ]);
  assert.deepEqual(
    items.map((item) => [item.value, item.label, item.hint]),
    [
      ['Esteira', 'Esteira', ''],
      ['supino', 'Supino reto', 'Peito'],
      ['remada', 'remada', ''],
    ]
  );
  assert.deepEqual(
    filterAutocompleteItems(items, 'reto peito').map((item) => item.value),
    ['supino']
  );
  assert.deepEqual(
    filterAutocompleteItems(items, 'ESTEIRA').map((item) => item.value),
    ['Esteira']
  );
  assert.equal(filterAutocompleteItems(items, 'inexistente').length, 0);
  assert.equal(filterAutocompleteItems(null, 'x').length, 0);
});

test('pie chart helpers normalize segments and build slice paths', () => {
  const segments = normalizePieSegments([
    { label: 'Peito', value: '34' },
    { label: 'Zero', value: 0 },
    { label: 'Neg', value: -2 },
    { label: 'Inválido', value: 'x' },
    { label: 'Costas', value: 26, color: 'var(--wts-teal)' },
    null,
    'Peito',
  ]);
  assert.equal(segments.length, 2);
  assert.deepEqual(
    segments.map((item) => [item.label, item.value]),
    [
      ['Peito', 34],
      ['Costas', 26],
    ]
  );
  assert.equal(segments[1].color, 'var(--wts-teal)');

  const quarter = pieSlicePath(0, 0.25);
  assert.match(quarter, /^M 80 80 L /);
  assert.match(quarter, / A 72 72 0 0 1 /);
  assert.match(quarter, / Z$/);
  assert.equal(pieSlicePath(0.5, 0.5), '');
  assert.equal(pieSlicePath(0.2, 0.1), '');
  const whole = pieSlicePath(0, 1);
  assert.equal((whole.match(/ A 72 72 0 1 1 /g) || []).length, 2);
  assert.equal(normalizePieSegments(null).length, 0);
});

test('color picker conversions round-trip and normalize hex values', () => {
  assert.equal(normalizeHexColor('#ABC'), '#aabbcc');
  assert.equal(normalizeHexColor(' #BD93F9 '), '#bd93f9');
  assert.equal(normalizeHexColor('not-a-color'), null);
  assert.deepEqual(hexToRgb('#ff0000'), { r: 255, g: 0, b: 0 });
  assert.deepEqual(rgbToHsv(255, 0, 0), { h: 0, s: 100, v: 100 });
  assert.equal(hsvToHex(0, 100, 100), '#ff0000');
  assert.equal(hsvToHex(120, 100, 50), '#008000');
  assert.equal(rgbToHex(189, 147, 249), '#bd93f9');
  const hsv = rgbToHsv(189, 147, 249);
  assert.equal(hsvToHex(hsv.h, hsv.s, hsv.v), '#bd93f9');
});

test('picker helpers normalize hours and format dates', () => {
  assert.equal(normalizeHourValue('7'), '07');
  assert.equal(normalizeHourValue('07:30'), '07');
  assert.equal(normalizeHourValue(23), '23');
  assert.equal(normalizeHourValue(24), null);
  assert.equal(normalizeHourValue('nope'), null);
  assert.equal(normalizeHourValue(''), '');
  assert.equal(formatPickerDate('2026-12-24', 'pt-BR'), '24 de dez. de 2026');
  assert.equal(formatPickerDate('bad', 'pt-BR'), '');
});

test('getRippleGeometry centers keyboard ripples and clamps click coordinates', () => {
  const rect = { left: 0, top: 0, width: 100, height: 40 };
  const centered = getRippleGeometry(rect, 0, 0, true);
  assert.equal(centered.x, 50);
  assert.equal(centered.y, 20);
  assert.equal(centered.radius, Math.hypot(50, 20));

  const corner = getRippleGeometry(rect, -10, 999, false);
  assert.equal(corner.x, 0);
  assert.equal(corner.y, 40);
  assert.equal(corner.radius, Math.hypot(100, 40));
});

test('computeTooltipPosition flips and clamps at viewport edges', () => {
  const viewport = { width: 400, height: 300 };
  const size = { width: 120, height: 32 };
  const normal = computeTooltipPosition({ left: 120, top: 140, width: 80, height: 32, bottom: 172, right: 200 }, size, 'top', viewport);
  assert.equal(normal.placement, 'top');
  assert.equal(normal.y, 140 - 32 - 8);

  const topEdge = computeTooltipPosition({ left: 60, top: 4, bottom: 36, width: 80, height: 32 }, size, 'top', viewport);
  assert.equal(topEdge.placement, 'bottom');
  assert.equal(topEdge.y, 36 + 8);

  const rightEdge = computeTooltipPosition({ left: 380, top: 100, bottom: 132, right: 390, width: 10, height: 32 }, size, 'right', viewport);
  assert.equal(rightEdge.placement, 'left');
  assert.ok(rightEdge.x >= 8);
  assert.ok(rightEdge.x + size.width <= viewport.width - 8);

  const clamped = computeTooltipPosition({ left: 395, top: 150, bottom: 182, width: 10, height: 32 }, size, 'top', viewport);
  assert.equal(clamped.x, viewport.width - size.width - 8);
});

test('stepQuantity increments, decrements and clamps to bounds', () => {
  assert.equal(stepQuantity(3, 1, 0, 10), 4);
  assert.equal(stepQuantity(3, -1, 0, 10), 2);
  assert.equal(stepQuantity(10, 1, 0, 10), 10);
  assert.equal(stepQuantity(0, -1, 0, 10), 0);
  assert.equal(stepQuantity('bad', 2, 0, 10), 2);
});

test('theme helpers normalize the four supported themes', () => {
  assert.deepEqual(WTS_THEMES, ['dracula', 'dark', 'light', 'ubuntu']);
  assert.equal(normalizeTheme('white'), 'light');
  assert.equal(normalizeTheme('ubuntu-dark'), 'ubuntu');
  assert.equal(normalizeTheme('unknown'), null);
  assert.equal(setWtsTheme('light'), 'light');
  assert.equal(getWtsTheme(), 'dracula');
  assert.equal(setWtsTheme('unknown'), 'dracula');
});
