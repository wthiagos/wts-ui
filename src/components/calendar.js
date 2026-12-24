/*
 * wts-ui <wts-calendar> — dependency-free date picker / calendar grid.
 * Attributes: value (YYYY-MM-DD), locale, first-day (0=Sunday), min, max,
 *             prev-label, next-label, weekday-labels
 * Events: change (bubbles) and wts-date-select with { value, date }.
 */
import { getStrings, resolveLocale, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};

export function toIsoDate(value) {
  if (!value) return '';
  try {
    const date = Temporal.PlainDate.from(value);
    return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

export function parseIsoDate(value) {
  const text = String(value ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  try {
    return Temporal.PlainDate.from(text);
  } catch {
    return null;
  }
}

export function buildMonthMatrix(year, month, firstDay = 0) {
  const first = Temporal.PlainDate.from({ year, month, day: 1 });
  const firstDayNormalized = ((Number(firstDay) % 7) + 7) % 7;
  const jsWeekday = first.dayOfWeek % 7; // Temporal: Monday=1..Sunday=7 -> Sunday=0..Saturday=6
  const offset = (jsWeekday - firstDayNormalized + 7) % 7;
  const cells = [];
  for (let i = 0; i < offset; i += 1) cells.push(null);
  for (let day = 1; day <= first.daysInMonth; day += 1) {
    cells.push(first.with({ day }));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

function svgChevron(direction) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', direction < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6');
  svg.append(path);
  return svg;
}

export class WtsCalendar extends HTMLElementBase {
  static get observedAttributes() {
    return ['value', 'locale', 'first-day', 'min', 'max', 'weekday-labels'];
  }

  constructor() {
    super();
    this._built = false;
    this._selected = '';
    const today = Temporal.Now.plainDateISO();
    this._viewYear = today.year;
    this._viewMonth = today.month; // 1-based
    this._autoAria = false;
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    if (!this.hasAttribute('aria-label')) {
      this._autoAria = true;
      const strings = getStrings(this.getAttribute('locale') ?? undefined);
      this.setAttribute('aria-label', this.getAttribute('label') || strings['calendar.label']);
    }

    this._selected = parseIsoDate(this.getAttribute('value'))
      ? this.getAttribute('value')
      : '';
    const initial = parseIsoDate(this._selected) ?? Temporal.Now.plainDateISO();
    this._viewYear = initial.year;
    this._viewMonth = initial.month;

    const box = document.createElement('div');
    box.className = 'wts-calendar-box';
    this.append(box);
    this._box = box;

    box.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const nav = target.closest('[data-wts-calendar-nav]');
      if (nav) {
        const direction = Number(nav.getAttribute('data-wts-calendar-nav'));
        this._changeMonth(direction);
        return;
      }
      const day = target.closest('[data-wts-calendar-day]');
      if (!day || day.hasAttribute('disabled')) return;
      const iso = day.getAttribute('data-wts-calendar-day');
      const date = parseIsoDate(iso);
      if (!date) return;
      this._selected = iso;
      this.setAttribute('value', iso);
      this._render();
      this._box
        .querySelector(`[data-wts-calendar-day="${iso}"]`)
        ?.focus?.();
      this.dispatchEvent(new Event('change', { bubbles: true }));
      this.dispatchEvent(
        new CustomEvent('wts-date-select', {
          bubbles: true,
          detail: { value: iso, date },
        })
      );
    });

    box.addEventListener('change', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLSelectElement)) return;
      let focusSelector = null;
      if (target.matches('[data-wts-calendar-month]')) {
        const month = Number(target.value);
        if (Number.isInteger(month) && month >= 1 && month <= 12) {
          this._viewMonth = month;
          focusSelector = '[data-wts-calendar-month]';
        }
      } else if (target.matches('[data-wts-calendar-year]')) {
        const year = Number(target.value);
        if (Number.isInteger(year)) {
          this._viewYear = year;
          focusSelector = '[data-wts-calendar-year]';
        }
      }
      if (!focusSelector) return;
      this._render();
      this._box.querySelector(focusSelector)?.focus?.();
      this.dispatchEvent(
        new CustomEvent('wts-month-change', {
          bubbles: true,
          detail: { year: this._viewYear, month: this._viewMonth },
        })
      );
    });

    this._render();
    this._unwatchLocale = watchWtsLocale(this, () => {
      this._applyLocale();
      this._render();
    });
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._built) return;
    if (name === 'value') {
      const parsed = parseIsoDate(newValue);
      if (parsed) {
        this._selected = newValue;
        this._viewYear = parsed.year;
        this._viewMonth = parsed.month;
      } else {
        this._selected = '';
      }
    }
    if (name === 'locale') this._applyLocale();
    this._render();
  }

  _applyLocale() {
    if (!this._autoAria) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    this.setAttribute('aria-label', this.getAttribute('label') || strings['calendar.label']);
  }

  get value() {
    return this._selected;
  }

  set value(next) {
    const parsed = parseIsoDate(next);
    if (!parsed) {
      this.removeAttribute('value');
      return;
    }
    this.setAttribute('value', next);
  }

  _locale() {
    return resolveLocale(this.getAttribute('locale') || undefined);
  }

  _firstDay() {
    const parsed = Number.parseInt(this.getAttribute('first-day') ?? '0', 10);
    return Number.isFinite(parsed) ? Math.min(6, Math.max(0, parsed)) : 0;
  }

  _changeMonth(direction) {
    const next = Temporal.PlainDate.from({
      year: this._viewYear,
      month: this._viewMonth,
      day: 1,
    }).add({ months: direction });
    this._viewYear = next.year;
    this._viewMonth = next.month;
    this._render();
  }

  _render() {
    if (!this._box) return;
    const locale = this._locale();
    const firstDay = this._firstDay();
    const todayIso = toIsoDate(Temporal.Now.plainDateISO());
    const min = this.getAttribute('min') || '';
    const max = this.getAttribute('max') || '';
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const prevLabel = this.getAttribute('prev-label') || strings['calendar.prev'];
    const nextLabel = this.getAttribute('next-label') || strings['calendar.next'];
    const monthStart = Temporal.PlainDate.from({
      year: this._viewYear,
      month: this._viewMonth,
      day: 1,
    });

    const head = document.createElement('div');
    head.className = 'wts-calendar-head';

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'wts-btn wts-btn-icon wts-btn-ghost wts-btn-sm';
    prev.setAttribute('data-wts-calendar-nav', '-1');
    prev.setAttribute('aria-label', prevLabel);
    prev.append(svgChevron(-1));

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'wts-btn wts-btn-icon wts-btn-ghost wts-btn-sm';
    next.setAttribute('data-wts-calendar-nav', '1');
    next.setAttribute('aria-label', nextLabel);
    next.append(svgChevron(1));

    const jump = document.createElement('div');
    jump.className = 'wts-calendar-jump';

    const monthSelect = document.createElement('select');
    monthSelect.className = 'wts-calendar-select';
    monthSelect.setAttribute('data-wts-calendar-month', '');
    monthSelect.setAttribute('aria-label', strings['calendar.month']);
    for (let month = 1; month <= 12; month += 1) {
      const option = document.createElement('option');
      option.value = String(month);
      let name;
      try {
        name = Temporal.PlainDate.from({ year: this._viewYear, month, day: 1 })
          .toLocaleString(locale, { month: 'long' });
      } catch {
        name = String(month);
      }
      option.textContent = name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
      option.selected = month === this._viewMonth;
      monthSelect.append(option);
    }

    const yearSelect = document.createElement('select');
    yearSelect.className = 'wts-calendar-select';
    yearSelect.setAttribute('data-wts-calendar-year', '');
    yearSelect.setAttribute('aria-label', strings['calendar.year']);
    for (let year = this._viewYear - 10; year <= this._viewYear + 10; year += 1) {
      const option = document.createElement('option');
      option.value = String(year);
      option.textContent = String(year);
      option.selected = year === this._viewYear;
      yearSelect.append(option);
    }

    jump.append(monthSelect, yearSelect);
    head.append(prev, jump, next);

    const table = document.createElement('table');
    table.className = 'wts-calendar-grid';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    const customLabels = (this.getAttribute('weekday-labels') ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    const weekdayRef = Temporal.PlainDate.from({ year: 2024, month: 1, day: 7 }); // Sunday
    for (let i = 0; i < 7; i += 1) {
      const weekday = (firstDay + i) % 7; // Sunday=0..Saturday=6
      const th = document.createElement('th');
      th.scope = 'col';
      let label = customLabels[weekday];
      if (!label) {
        try {
          label = weekdayRef
            .add({ days: weekday })
            .toLocaleString(locale, { weekday: 'short' })
            .replace('.', '')
            .slice(0, 3);
        } catch {
          label = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][weekday] ?? '';
        }
      }
      th.textContent = label;
      headRow.append(th);
    }
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    for (const week of buildMonthMatrix(this._viewYear, this._viewMonth, firstDay)) {
      const row = document.createElement('tr');
      for (const day of week) {
        const td = document.createElement('td');
        if (!day) {
          const empty = document.createElement('span');
          empty.className = 'wts-calendar-empty';
          empty.setAttribute('aria-hidden', 'true');
          td.append(empty);
        } else {
          const iso = toIsoDate(day);
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'wts-calendar-day';
          button.dataset.wtsCalendarDay = iso;
          button.setAttribute('data-wts-calendar-day', iso);
          button.textContent = String(day.day);
          try {
            button.setAttribute(
              'aria-label',
              day.toLocaleString(locale, { dateStyle: 'full' })
            );
          } catch {
            button.setAttribute('aria-label', iso);
          }
          if (iso === todayIso) button.setAttribute('aria-current', 'date');
          button.setAttribute('aria-pressed', iso === this._selected ? 'true' : 'false');
          if ((min && iso < min) || (max && iso > max)) button.disabled = true;
          td.append(button);
        }
        row.append(td);
      }
      tbody.append(row);
    }
    table.append(thead, tbody);

    this._box.replaceChildren(head, table);
  }
}

export function registerWtsCalendar() {
  if (globalThis.customElements && !customElements.get('wts-calendar')) {
    customElements.define('wts-calendar', WtsCalendar);
  }
}

registerWtsCalendar();
