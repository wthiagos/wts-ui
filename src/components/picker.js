/*
 * wts-ui date and hour picker fields:
 *  <wts-date-picker name="date" label="Date" value="2026-12-24" clearable></wts-date-picker>
 *  <wts-hour-picker name="hour" label="Hour" value="07" clearable></wts-hour-picker>
 * Both open a fixed viewport-aware panel, support clearing/resetting and emit
 * change events (plus wts-date-change / wts-hour-change / clear events).
 */
import { getStrings, resolveLocale, watchWtsLocale } from '../i18n.js';
import { computeTooltipPosition } from './tooltip.js';
import { parseIsoDate, toIsoDate } from './calendar.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
const SVG_NS = 'http://www.w3.org/2000/svg';
let datePickerCounter = 0;
let hourPickerCounter = 0;

function createPickerIcon(shapes) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    svg.append(node);
  }
  return svg;
}

export function normalizeHourValue(value) {
  if (value === null || value === undefined || value === '') return '';
  const text = String(value).trim();
  const match = /^(\d{1,2})(?::\d{2})?$/.exec(text);
  if (!match) return null;
  const hour = Number(match[1]);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  return String(hour).padStart(2, '0');
}

export function formatPickerDate(iso, locale = 'pt-BR') {
  const date = parseIsoDate(iso);
  if (!date) return '';
  try {
    return date.toLocaleString(locale, { dateStyle: 'medium' });
  } catch {
    return iso;
  }
}

function createPickerField(host, { label, placeholder, clearLabel }) {
  const wrap = document.createElement('div');
  wrap.className = 'wts-picker';
  if (label) {
    const labelEl = document.createElement('span');
    labelEl.className = 'wts-label wts-picker-label';
    labelEl.textContent = label;
    wrap.append(labelEl);
  }
  const field = document.createElement('div');
  field.className = 'wts-picker-field';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'wts-picker-trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-expanded', 'false');
  const valueEl = document.createElement('span');
  valueEl.className = 'wts-picker-value';
  const icon = document.createElement('span');
  icon.className = 'wts-icon wts-picker-icon';
  icon.setAttribute('aria-hidden', 'true');
  trigger.append(valueEl, icon);
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'wts-picker-clear';
  clear.setAttribute('aria-label', clearLabel);
  clear.textContent = '\u00d7';
  field.append(trigger, clear);
  wrap.append(field);
  const hidden = document.createElement('input');
  hidden.type = 'hidden';
  hidden.className = 'wts-picker-hidden';
  wrap.append(hidden);
  host.replaceChildren(wrap);
  return { wrap, field, trigger, valueEl, icon, clear, hidden };
}

function positionPickerPanel(panel, trigger) {
  const rect = panel.getBoundingClientRect();
  const pos = computeTooltipPosition(
    trigger.getBoundingClientRect(),
    { width: rect.width, height: rect.height },
    'bottom',
    { width: window.innerWidth, height: window.innerHeight },
    8,
    8
  );
  panel.style.left = `${Math.round(pos.x)}px`;
  panel.style.top = `${Math.round(pos.y)}px`;
}

/* ---------------- Date picker ---------------- */
export class WtsDatePicker extends HTMLElementBase {
  static get observedAttributes() {
    return ['value', 'label', 'locale', 'name', 'min', 'max', 'placeholder', 'disabled', 'clearable'];
  }

  constructor() {
    super();
    this._built = false;
    this._value = '';
    this._open = false;
    this._uid = `wts-date-picker-${++datePickerCounter}`;
    this._reflecting = false;
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
    this._reposition = this._reposition.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    this.classList.add('wts-date-picker');
    const parsed = parseIsoDate(this.getAttribute('value'));
    this._value = parsed ? toIsoDate(parsed) : '';
    const field = createPickerField(this, {
      label: this.getAttribute('label') ?? '',
      placeholder: this.getAttribute('placeholder') ?? '',
      clearLabel: getStrings(this.getAttribute('locale') ?? undefined)['datePicker.clear'],
    });
    this._field = field;
    if (this.getAttribute('name')) field.hidden.name = this.getAttribute('name');
    if (field.trigger) {
      field.trigger.disabled = this._isDisabled();
      field.clear.disabled = this._isDisabled();
    }
    field.trigger.addEventListener('click', () => {
      if (this._isDisabled()) return;
      if (this._open) this.close();
      else this.open();
    });
    field.clear.addEventListener('click', () => {
      if (this._isDisabled()) return;
      this.reset();
    });
    field.icon.replaceChildren(
      createPickerIcon([
        ['rect', { x: '3', y: '5', width: '18', height: '16', rx: '2' }],
        ['path', { d: 'M3 10h18M8 3v4M16 3v4' }],
      ])
    );
    this._applyLocale();
    this._syncDisplay();
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLocale());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    if (this._open) this.close(false);
    this._panel?.remove();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._built || this._reflecting) return;
    if (name === 'value') {
      const parsed = parseIsoDate(newValue);
      this._value = parsed ? toIsoDate(parsed) : '';
      this._syncDisplay();
      if (this._calendar) {
        this._reflecting = true;
        if (this._value) this._calendar.setAttribute('value', this._value);
        else this._calendar.removeAttribute('value');
        this._reflecting = false;
      }
    } else if (name === 'name') {
      if (this._field) this._field.hidden.name = newValue ?? '';
    } else if (name === 'disabled') {
      const disabled = this._isDisabled();
      if (this._field) {
        this._field.trigger.disabled = disabled;
        this._field.clear.disabled = disabled;
      }
    } else if (name === 'min' && this._calendar) {
      this._calendar.setAttribute('min', newValue ?? '');
    } else if (name === 'max' && this._calendar) {
      this._calendar.setAttribute('max', newValue ?? '');
    } else if (name === 'clearable') {
      this._syncClearVisibility();
    }
    if (name === 'label' || name === 'locale' || name === 'placeholder') this._applyLocale();
    this._syncDisplay();
  }

  _isDisabled() {
    return this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false';
  }

  _isClearable() {
    return this.getAttribute('clearable') !== 'false';
  }

  _syncClearVisibility() {
    if (this._field) this._field.clear.hidden = !this._isClearable() || !this._value;
  }

  get value() {
    return this._value;
  }

  set value(next) {
    const parsed = parseIsoDate(next);
    this._value = parsed ? toIsoDate(parsed) : '';
    if (this._built) {
      this._reflecting = true;
      if (this._value) this.setAttribute('value', this._value);
      else this.removeAttribute('value');
      this._reflecting = false;
      if (this._calendar) {
        if (this._value) this._calendar.setAttribute('value', this._value);
        else this._calendar.removeAttribute('value');
      }
      this._syncDisplay();
    }
  }

  _locale() {
    return resolveLocale(this.getAttribute('locale') || this.getAttribute('locale') || undefined);
  }

  _applyLocale() {
    if (!this._field) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const locale = this._locale();
    const label = this.getAttribute('label') || '';
    const placeholder = this.getAttribute('placeholder') || strings['datePicker.placeholder'];
    if (label) {
      const labelEl = this._field.wrap.querySelector('.wts-picker-label');
      if (labelEl) labelEl.textContent = label;
    }
    if (this._field && this._field.trigger) {
      this._field.trigger.disabled = this._isDisabled();
      this._field.trigger.setAttribute('aria-label', label || placeholder);
    }
    this._placeholder = placeholder;
    this._field.clear.setAttribute('aria-label', strings['datePicker.clear']);
    if (this._calendar) this._calendar.setAttribute('locale', locale);
    if (this._panel) this._panel.setAttribute('aria-label', label || strings['datePicker.label']);
    if (this._todayBtn) this._todayBtn.textContent = strings['picker.today'];
    if (this._clearBtn) this._clearBtn.textContent = strings['picker.clear'];
    if (this._closeBtn) this._closeBtn.textContent = strings['picker.close'];
    this._syncDisplay();
  }

  _syncDisplay() {
    if (!this._field) return;
    const label = this._field.wrap.querySelector('.wts-picker-value');
    const locale = this._locale();
    const display = formatPickerDate(this._value, locale);
    label.textContent = display || this._placeholder || '';
    label.classList.toggle('is-placeholder', !display);
    this._field.hidden.value = this._value;
    this._syncClearVisibility();
  }

  _buildPanel() {
    const panel = document.createElement('div');
    panel.className = 'wts-picker-panel wts-date-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.id = `${this._uid}-panel`;

    const calendar = document.createElement('wts-calendar');
    calendar.setAttribute('locale', this._locale());
    calendar.setAttribute('clearable', '');
    if (this._value) calendar.setAttribute('value', this._value);
    if (this.getAttribute('min')) calendar.setAttribute('min', this.getAttribute('min'));
    if (this.getAttribute('max')) calendar.setAttribute('max', this.getAttribute('max'));
    calendar.addEventListener('wts-date-select', (event) => {
      this.value = event.detail.value;
      this._emitChange('change', { value: this._value });
      this.close();
    });
    calendar.addEventListener('wts-date-clear', () => {
      if (this._suppressCalendarEvents) return;
      this.value = '';
      this._emitChange('change', { value: '' });
    });

    const foot = document.createElement('div');
    foot.className = 'wts-picker-panel-foot';
    const todayBtn = document.createElement('button');
    todayBtn.type = 'button';
    todayBtn.className = 'wts-btn wts-btn-sm';
    todayBtn.addEventListener('click', () => {
      const today = toIsoDate(Temporal.Now.plainDateISO());
      this.value = today;
      this._emitChange('change', { value: today });
      this.close();
    });
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'wts-btn wts-btn-sm';
    clearBtn.addEventListener('click', () => this.reset());
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'wts-btn wts-btn-sm';
    closeBtn.addEventListener('click', () => this.close());
    foot.append(todayBtn, clearBtn, closeBtn);

    panel.append(calendar, foot);
    document.body.append(panel);
    this._panel = panel;
    this._calendar = calendar;
    this._todayBtn = todayBtn;
    this._clearBtn = clearBtn;
    this._closeBtn = closeBtn;
    this._applyLocale();
  }

  _emitChange(type, detail) {
    const event = new CustomEvent(type, { bubbles: true, detail });
    this.dispatchEvent(event);
    this.dispatchEvent(new CustomEvent('wts-date-change', { bubbles: true, detail }));
    if (type === 'change') {
      this.dispatchEvent(new CustomEvent('input', { bubbles: true, detail }));
    }
  }

  reset() {
    this.value = '';
    if (this._calendar) {
      this._suppressCalendarEvents = true;
      this._calendar.reset();
      this._suppressCalendarEvents = false;
    }
    this.close(false);
    this._emitChange('change', { value: '' });
    this.dispatchEvent(new CustomEvent('wts-date-clear', { bubbles: true, detail: { value: '' } }));
    if (this._field) this._field.trigger.focus();
  }

  _reposition() {
    if (this._open && this._panel) positionPickerPanel(this._panel, this._field.trigger);
  }

  open() {
    if (!this._built || this._isDisabled()) return;
    if (!this._panel) this._buildPanel();
    if (this._open) return;
    this._open = true;
    this._panel.hidden = false;
    this._panel.classList.add('is-open');
    this._field.trigger.setAttribute('aria-expanded', 'true');
    this._reposition();
    requestAnimationFrame(() => {
      this._reposition();
      this._calendar?.querySelector('[data-wts-calendar-picker="month"]')?.focus?.({ preventScroll: true });
    });
    document.addEventListener('pointerdown', this._onPointerDown, true);
    document.addEventListener('keydown', this._onKeydown);
    window.addEventListener('resize', this._reposition);
    window.addEventListener('scroll', this._reposition, true);
  }

  close(restoreFocus = true) {
    if (!this._open) return;
    this._open = false;
    this._panel.hidden = true;
    this._panel.classList.remove('is-open');
    this._field.trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', this._onPointerDown, true);
    document.removeEventListener('keydown', this._onKeydown);
    window.removeEventListener('resize', this._reposition);
    window.removeEventListener('scroll', this._reposition, true);
    if (restoreFocus) this._field.trigger.focus();
  }

  _onPointerDown(event) {
    if (!this._open) return;
    const target = event.target;
    if (target instanceof Node && (this._panel.contains(target) || this._field.wrap.contains(target))) return;
    this.close(false);
  }

  _onKeydown(event) {
    if (event.key !== 'Escape' || !this._open) return;
    // Let nested calendar dialogs handle their own Escape first.
    if (document.querySelector('dialog[open].wts-calendar-dialog')) return;
    event.preventDefault();
    this.close();
  }
}

/* ---------------- Hour picker ---------------- */
export class WtsHourPicker extends HTMLElementBase {
  static get observedAttributes() {
    return ['value', 'label', 'locale', 'name', 'placeholder', 'disabled', 'clearable'];
  }

  constructor() {
    super();
    this._built = false;
    this._value = '';
    this._open = false;
    this._uid = `wts-hour-picker-${++hourPickerCounter}`;
    this._reflecting = false;
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
    this._reposition = this._reposition.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    this.classList.add('wts-hour-picker');
    this._value = normalizeHourValue(this.getAttribute('value')) ?? '';
    const field = createPickerField(this, {
      label: this.getAttribute('label') ?? '',
      placeholder: this.getAttribute('placeholder') ?? '',
      clearLabel: getStrings(this.getAttribute('locale') ?? undefined)['hourPicker.clear'],
    });
    this._field = field;
    if (this.getAttribute('name')) field.hidden.name = this.getAttribute('name');
    field.trigger.addEventListener('click', () => {
      if (this._isDisabled()) return;
      if (this._open) this.close();
      else this.open();
    });
    field.clear.addEventListener('click', () => {
      if (this._isDisabled()) return;
      this.reset();
    });
    field.icon.replaceChildren(
      createPickerIcon([
        ['circle', { cx: '12', cy: '12', r: '9' }],
        ['path', { d: 'M12 7v5l3 2' }],
      ])
    );
    this._applyLocale();
    this._syncDisplay();
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLocale());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    if (this._open) this.close(false);
    this._panel?.remove();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._built || this._reflecting) return;
    if (name === 'value') {
      this._value = normalizeHourValue(newValue) ?? '';
      this._syncDisplay();
      if (this._panel) this._syncOptions();
    } else if (name === 'name') {
      if (this._field) this._field.hidden.name = newValue ?? '';
    } else if (name === 'disabled') {
      const disabled = this._isDisabled();
      if (this._field) {
        this._field.trigger.disabled = disabled;
        this._field.clear.disabled = disabled;
      }
    } else if (name === 'clearable') {
      this._syncClearVisibility();
    }
    if (name === 'label' || name === 'locale' || name === 'placeholder') this._applyLocale();
    this._syncDisplay();
  }

  _isDisabled() {
    return this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false';
  }

  _isClearable() {
    return this.getAttribute('clearable') !== 'false';
  }

  _syncClearVisibility() {
    if (this._field) this._field.clear.hidden = !this._isClearable() || !this._value;
  }

  get value() {
    return this._value;
  }

  set value(next) {
    const normalized = normalizeHourValue(next);
    this._value = normalized ?? '';
    if (this._built) {
      this._reflecting = true;
      if (this._value) this.setAttribute('value', this._value);
      else this.removeAttribute('value');
      this._reflecting = false;
      this._syncDisplay();
      if (this._panel) this._syncOptions();
    }
  }

  _applyLocale() {
    if (!this._field) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const label = this.getAttribute('label') || '';
    const placeholder = this.getAttribute('placeholder') || strings['hourPicker.placeholder'];
    if (label) {
      const labelEl = this._field.wrap.querySelector('.wts-picker-label');
      if (labelEl) labelEl.textContent = label;
    }
    this._placeholder = placeholder;
    this._field.trigger.setAttribute('aria-label', label || placeholder);
    this._field.clear.setAttribute('aria-label', strings['hourPicker.clear']);
    if (this._panel) {
      this._panel.setAttribute('aria-label', label || strings['hourPicker.label']);
      if (this._clearBtn) this._clearBtn.textContent = strings['picker.clear'];
      if (this._closeBtn) this._closeBtn.textContent = strings['picker.close'];
    }
    this._syncDisplay();
  }

  _syncDisplay() {
    if (!this._field) return;
    const valueEl = this._field.wrap.querySelector('.wts-picker-value');
    const display = this._value ? `${this._value} h` : '';
    valueEl.textContent = display || this._placeholder || '';
    valueEl.classList.toggle('is-placeholder', !display);
    this._field.hidden.value = this._value;
    this._syncClearVisibility();
  }

  _buildPanel() {
    const panel = document.createElement('div');
    panel.className = 'wts-picker-panel wts-hour-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.id = `${this._uid}-panel`;

    const grid = document.createElement('div');
    grid.className = 'wts-hour-grid';
    for (let hour = 0; hour < 24; hour += 1) {
      const value = String(hour).padStart(2, '0');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wts-hour-option';
      button.dataset.hour = value;
      button.textContent = `${value} h`;
      button.addEventListener('click', () => {
        this.value = value;
        this._emitChange('change', { value });
        this.close();
      });
      grid.append(button);
    }

    const foot = document.createElement('div');
    foot.className = 'wts-picker-panel-foot';
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'wts-btn wts-btn-sm';
    clearBtn.addEventListener('click', () => this.reset());
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'wts-btn wts-btn-sm';
    closeBtn.addEventListener('click', () => this.close());
    foot.append(clearBtn, closeBtn);

    panel.append(grid, foot);
    document.body.append(panel);
    this._panel = panel;
    this._grid = grid;
    this._clearBtn = clearBtn;
    this._closeBtn = closeBtn;
    this._applyLocale();
    this._syncOptions();
  }

  _syncOptions() {
    if (!this._grid) return;
    for (const button of this._grid.querySelectorAll('.wts-hour-option')) {
      const selected = button.dataset.hour === this._value;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    }
  }

  _emitChange(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
    this.dispatchEvent(new CustomEvent('wts-hour-change', { bubbles: true, detail }));
    if (type === 'change') this.dispatchEvent(new CustomEvent('input', { bubbles: true, detail }));
  }

  reset() {
    this.value = '';
    this.close(false);
    this._emitChange('change', { value: '' });
    this.dispatchEvent(new CustomEvent('wts-hour-clear', { bubbles: true, detail: { value: '' } }));
    if (this._field) this._field.trigger.focus();
  }

  _reposition() {
    if (this._open && this._panel) positionPickerPanel(this._panel, this._field.trigger);
  }

  open() {
    if (!this._built || this._isDisabled()) return;
    if (!this._panel) this._buildPanel();
    if (this._open) return;
    this._open = true;
    this._panel.hidden = false;
    this._panel.classList.add('is-open');
    this._field.trigger.setAttribute('aria-expanded', 'true');
    this._reposition();
    requestAnimationFrame(() => {
      this._reposition();
      (this._grid?.querySelector('.is-selected') ?? this._grid?.querySelector('.wts-hour-option'))?.focus?.({ preventScroll: true });
    });
    document.addEventListener('pointerdown', this._onPointerDown, true);
    document.addEventListener('keydown', this._onKeydown);
    window.addEventListener('resize', this._reposition);
    window.addEventListener('scroll', this._reposition, true);
  }

  close(restoreFocus = true) {
    if (!this._open) return;
    this._open = false;
    this._panel.hidden = true;
    this._panel.classList.remove('is-open');
    this._field.trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', this._onPointerDown, true);
    document.removeEventListener('keydown', this._onKeydown);
    window.removeEventListener('resize', this._reposition);
    window.removeEventListener('scroll', this._reposition, true);
    if (restoreFocus) this._field.trigger.focus();
  }

  _onPointerDown(event) {
    if (!this._open) return;
    const target = event.target;
    if (target instanceof Node && (this._panel.contains(target) || this._field.wrap.contains(target))) return;
    this.close(false);
  }

  _onKeydown(event) {
    if (event.key !== 'Escape' || !this._open) return;
    event.preventDefault();
    this.close();
  }
}

export function registerWtsDatePicker() {
  if (globalThis.customElements && !customElements.get('wts-date-picker')) {
    customElements.define('wts-date-picker', WtsDatePicker);
  }
}

export function registerWtsHourPicker() {
  if (globalThis.customElements && !customElements.get('wts-hour-picker')) {
    customElements.define('wts-hour-picker', WtsHourPicker);
  }
}

registerWtsDatePicker();
registerWtsHourPicker();
