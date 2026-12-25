/*
 * wts-ui <wts-calendar> — dependency-free date picker / calendar grid.
 * Attributes: value (YYYY-MM-DD), locale, first-day (0=Sunday), min, max,
 *             prev-label, next-label, weekday-labels, marked (ISO dates)
 * Events: change (bubbles), wts-date-select with { value, date } and
 *         wts-month-change with { year, month, direction? }.
 */
import { getStrings, resolveLocale, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
let calendarCounter = 0;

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

export function parseViewMonth(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value ?? '').trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  return { year, month };
}

export function parseMarkedDates(value) {
  const raw =
    value instanceof Set
      ? [...value]
      : Array.isArray(value)
        ? value
        : String(value ?? '').split(/[\s,]+/);
  const result = new Set();
  for (const item of raw) {
    const iso = toIsoDate(String(item ?? '').trim());
    if (iso) result.add(iso);
  }
  return result;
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
  path.setAttribute('d', direction < 0 ? 'M15 6l-6 6 6 6' : direction > 1 ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6');
  svg.append(path);
  return svg;
}

export class WtsCalendar extends HTMLElementBase {
  static get observedAttributes() {
    return ['value', 'locale', 'first-day', 'min', 'max', 'weekday-labels', 'clearable', 'marked', 'view'];
  }

  constructor() {
    super();
    this._built = false;
    this._selected = '';
    this._marked = new Set();
    this._markedFromProperty = false;
    this._uid = `wts-calendar-${++calendarCounter}`;
    const today = Temporal.Now.plainDateISO();
    this._viewYear = today.year;
    this._viewMonth = today.month; // 1-based
    this._autoAria = false;
    this._dialog = null;
    this._pickerOpen = null;
    this._lastPickerTrigger = null;
    this._yearStart = today.year - 5;
    this._yearEnd = this._yearStart + 11;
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
    if (!this._markedFromProperty) this._marked = parseMarkedDates(this.getAttribute('marked') ?? '');
    const initial =
      parseIsoDate(this._selected) ??
      parseViewMonth(this.getAttribute('view')) ??
      Temporal.Now.plainDateISO();
    this._viewYear = initial.year;
    this._viewMonth = initial.month;

    const box = document.createElement('div');
    box.className = 'wts-calendar-box';
    this.append(box);
    this._box = box;

    box.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-wts-calendar-clear]')) {
        event.preventDefault();
        this.reset({ focus: true });
        return;
      }
      const picker = target.closest('[data-wts-calendar-picker]');
      if (picker) {
        event.preventDefault();
        this._openPicker(picker.getAttribute('data-wts-calendar-picker') === 'year' ? 'year' : 'month');
        return;
      }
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

    this._render();
    this._unwatchLocale = watchWtsLocale(this, () => {
      this._applyLocale();
      this._render();
      if (this._dialog?.open) this._renderPicker();
    });
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    if (this._dialog?.open) this._dialog.close();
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
    if (name === 'marked') {
      this._markedFromProperty = false;
      this._marked = parseMarkedDates(newValue ?? '');
    }
    if (name === 'view') {
      const parsedView = parseViewMonth(newValue);
      if (parsedView) {
        this._viewYear = parsedView.year;
        this._viewMonth = parsedView.month;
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

  get markedDates() {
    return [...this._marked].sort();
  }

  set markedDates(value) {
    this._markedFromProperty = true;
    this._marked = parseMarkedDates(value);
    if (this._built) this._render();
  }

  get view() {
    return { year: this._viewYear, month: this._viewMonth };
  }

  _locale() {
    return resolveLocale(this.getAttribute('locale') || undefined);
  }

  _firstDay() {
    const parsed = Number.parseInt(this.getAttribute('first-day') ?? '0', 10);
    return Number.isFinite(parsed) ? Math.min(6, Math.max(0, parsed)) : 0;
  }

  reset(options = {}) {
    const today = Temporal.Now.plainDateISO();
    this._selected = '';
    this._viewYear = today.year;
    this._viewMonth = today.month;
    if (!this._built) return;
    if (this.hasAttribute('value')) {
      this.removeAttribute('value');
    } else {
      this._render();
    }
    this.dispatchEvent(new Event('change', { bubbles: true }));
    this.dispatchEvent(new CustomEvent('wts-date-clear', { bubbles: true, detail: { value: '' } }));
    if (options.focus) {
      this._box?.querySelector('[data-wts-calendar-picker="month"]')?.focus?.();
    }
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
    this.dispatchEvent(
      new CustomEvent('wts-month-change', {
        bubbles: true,
        detail: {
          year: this._viewYear,
          month: this._viewMonth,
          direction: direction < 0 ? -1 : 1,
        },
      })
    );
  }

  _monthLabel(year, month, locale) {
    let name;
    try {
      name = Temporal.PlainDate.from({ year, month, day: 1 })
        .toLocaleString(locale, { month: 'long' });
    } catch {
      name = String(month);
    }
    return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
  }

  _ensureDialog() {
    if (this._dialog) return this._dialog;
    const dialog = document.createElement('dialog');
    dialog.className = 'wts-calendar-dialog';
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) this._closePicker();
    });
    dialog.addEventListener('close', () => {
      this._pickerOpen = null;
      this._syncPickerAria();
      const trigger = this._lastPickerTrigger;
      this._lastPickerTrigger = null;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    });
    this._dialog = dialog;
    this.append(dialog);
    return dialog;
  }

  _syncPickerAria() {
    if (!this._box) return;
    for (const mode of ['month', 'year']) {
      const trigger = this._box.querySelector(`[data-wts-calendar-picker="${mode}"]`);
      if (!trigger) continue;
      const expanded = Boolean(this._dialog?.open && this._pickerOpen === mode);
      trigger.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      trigger.setAttribute('aria-haspopup', 'dialog');
    }
  }

  _openPicker(mode) {
    const dialog = this._ensureDialog();
    this._pickerOpen = mode === 'year' ? 'year' : 'month';
    this._lastPickerTrigger = this._box.querySelector(
      `[data-wts-calendar-picker="${this._pickerOpen}"]`
    );
    if (this._pickerOpen === 'year') {
      this._yearStart = this._viewYear - 5;
      this._yearEnd = this._yearStart + 11;
    }
    this._renderPicker();
    if (!dialog.open) dialog.showModal();
    this._syncPickerAria();
    const selected = dialog.querySelector('.is-selected') ?? dialog.querySelector('button');
    selected?.focus?.();
    selected?.scrollIntoView?.({ block: 'nearest' });
  }

  _closePicker() {
    if (this._dialog?.open) this._dialog.close();
  }

  _pickMonth(month) {
    if (!Number.isInteger(month) || month < 1 || month > 12) return;
    this._viewMonth = month;
    this._closePicker();
    this._render();
    this._box
      .querySelector('[data-wts-calendar-picker="month"]')
      ?.focus?.();
    this.dispatchEvent(
      new CustomEvent('wts-month-change', {
        bubbles: true,
        detail: { year: this._viewYear, month: this._viewMonth },
      })
    );
  }

  _pickYear(year) {
    if (!Number.isInteger(year)) return;
    this._viewYear = year;
    this._closePicker();
    this._render();
    this._box
      .querySelector('[data-wts-calendar-picker="year"]')
      ?.focus?.();
    this.dispatchEvent(
      new CustomEvent('wts-month-change', {
        bubbles: true,
        detail: { year: this._viewYear, month: this._viewMonth },
      })
    );
  }

  _renderPicker() {
    const dialog = this._dialog;
    const mode = this._pickerOpen;
    if (!dialog || !mode) return;
    const locale = this._locale();
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const titleId = `${this._uid}-picker-title`;
    dialog.setAttribute('aria-labelledby', titleId);
    dialog.replaceChildren();

    const inner = document.createElement('div');
    inner.className = 'wts-calendar-dialog-inner';

    const header = document.createElement('div');
    header.className = 'wts-calendar-dialog-head';
    const title = document.createElement('h2');
    title.id = titleId;
    title.textContent = mode === 'month' ? strings['calendar.monthDialog'] : strings['calendar.yearDialog'];
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'wts-btn wts-btn-icon wts-btn-sm wts-btn-ghost';
    close.setAttribute('aria-label', strings['calendar.close']);
    close.textContent = '\u00d7';
    close.addEventListener('click', () => this._closePicker());
    header.append(title, close);

    const body = document.createElement('div');
    body.className = 'wts-calendar-dialog-body';

    if (mode === 'month') {
      const grid = document.createElement('div');
      grid.className = 'wts-calendar-month-grid';
      grid.setAttribute('role', 'group');
      grid.setAttribute('aria-label', strings['calendar.month']);
      for (let month = 1; month <= 12; month += 1) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'wts-calendar-option wts-calendar-month-option';
        button.dataset.month = String(month);
        const selected = month === this._viewMonth;
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        button.textContent = this._monthLabel(this._viewYear, month, locale);
        button.addEventListener('click', () => this._pickMonth(month));
        grid.append(button);
      }
      body.append(grid);
    } else {
      const scroll = document.createElement('div');
      scroll.className = 'wts-calendar-year-scroll';
      const prev = document.createElement('button');
      prev.type = 'button';
      prev.className = 'wts-calendar-load wts-calendar-load-prev';
      prev.textContent = strings['calendar.prevYears'];
      prev.addEventListener('click', () => this._loadPreviousYears());
      const grid = document.createElement('div');
      grid.className = 'wts-calendar-year-grid';
      grid.setAttribute('role', 'group');
      grid.setAttribute('aria-label', strings['calendar.year']);
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'wts-calendar-load wts-calendar-load-next';
      next.textContent = strings['calendar.nextYears'];
      next.addEventListener('click', () => this._loadNextYears());
      scroll.append(prev, grid, next);
      scroll.addEventListener('scroll', () => {
        if (!scroll.isConnected) return;
        if (scroll.scrollTop <= 16) this._loadPreviousYears();
        else if (scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight <= 16) {
          this._loadNextYears();
        }
      });
      body.append(scroll);
      this._yearScroll = scroll;
      this._yearGrid = grid;
      this._renderYearOptions();
      requestAnimationFrame(() => {
        const selected = grid.querySelector('.is-selected');
        selected?.scrollIntoView?.({ block: 'nearest' });
      });
    }

    inner.append(header, body);
    dialog.append(inner);
    this._syncPickerAria();
  }

  _renderYearOptions() {
    const grid = this._yearGrid;
    if (!grid) return;
    grid.replaceChildren();
    for (let year = this._yearStart; year <= this._yearEnd; year += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wts-calendar-option wts-calendar-year-option';
      button.dataset.year = String(year);
      const selected = year === this._viewYear;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
      button.textContent = String(year);
      button.addEventListener('click', () => this._pickYear(year));
      grid.append(button);
    }
  }

  _loadPreviousYears() {
    if (!this._yearScroll || !this._yearGrid) return;
    const scroll = this._yearScroll;
    const previousHeight = scroll.scrollHeight;
    const previousTop = scroll.scrollTop;
    this._yearStart -= 12;
    this._renderYearOptions();
    scroll.scrollTop = previousTop + (scroll.scrollHeight - previousHeight);
  }

  _loadNextYears() {
    if (!this._yearScroll || !this._yearGrid) return;
    this._yearEnd += 12;
    this._renderYearOptions();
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

    const monthLabel = this._monthLabel(this._viewYear, this._viewMonth, locale);
    const monthButton = document.createElement('button');
    monthButton.type = 'button';
    monthButton.className = 'wts-calendar-select wts-calendar-month-btn';
    monthButton.setAttribute('data-wts-calendar-picker', 'month');
    monthButton.setAttribute('aria-haspopup', 'dialog');
    monthButton.setAttribute('aria-expanded', 'false');
    monthButton.setAttribute('aria-label', `${strings['calendar.month']}: ${monthLabel} ${this._viewYear}`);
    monthButton.append(monthLabel, svgChevron(2));

    const yearButton = document.createElement('button');
    yearButton.type = 'button';
    yearButton.className = 'wts-calendar-select wts-calendar-year-btn';
    yearButton.setAttribute('data-wts-calendar-picker', 'year');
    yearButton.setAttribute('aria-haspopup', 'dialog');
    yearButton.setAttribute('aria-expanded', 'false');
    yearButton.setAttribute('aria-label', `${strings['calendar.year']}: ${this._viewYear}`);
    yearButton.append(String(this._viewYear), svgChevron(2));

    jump.append(monthButton, yearButton);
    head.append(prev, jump, next);
    if (this.hasAttribute('clearable') && this.getAttribute('clearable') !== 'false') {
      const clearButton = document.createElement('button');
      clearButton.type = 'button';
      clearButton.className = 'wts-btn wts-btn-icon wts-btn-sm wts-btn-ghost wts-calendar-clear';
      clearButton.setAttribute('data-wts-calendar-clear', '');
      clearButton.setAttribute('aria-label', strings['calendar.clear']);
      clearButton.textContent = '\u00d7';
      head.append(clearButton);
    }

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
          const marked = this._marked.has(iso);
          if (marked) {
            button.classList.add('is-marked');
            button.setAttribute('data-wts-calendar-marked', 'true');
          }
          let ariaLabel = iso;
          try {
            ariaLabel = day.toLocaleString(locale, { dateStyle: 'full' });
          } catch {
            ariaLabel = iso;
          }
          if (marked) ariaLabel = `${ariaLabel} — ${strings['calendar.marked']}`;
          button.setAttribute('aria-label', ariaLabel);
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
