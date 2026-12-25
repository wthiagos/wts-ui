/*
 * wts-ui <wts-color-picker> — themed in-page color picker (no OS dialog).
 * Renders a swatch trigger plus a fixed panel with saturation/value area,
 * hue slider, hex input and quick presets. Falls back cleanly without JS.
 *
 * Markup: <wts-color-picker name="accent" value="#bd93f9" label="Accent"></wts-color-picker>
 */
import { getStrings, watchWtsLocale } from '../i18n.js';
import { computeTooltipPosition } from './tooltip.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
const PRESETS = ['#bd93f9', '#8be9fd', '#ff79c6', '#50fa7b', '#ffb86c', '#ff5555', '#f1fa8c', '#f8f8f2'];
let pickerCounter = 0;

export function normalizeHexColor(value) {
  const text = String(value ?? '').trim();
  const short = /^#([0-9a-f]{3})$/i.exec(text);
  if (short) {
    return `#${short[1].split('').map((char) => char + char).join('').toLowerCase()}`;
  }
  const full = /^#([0-9a-f]{6})$/i.exec(text);
  return full ? `#${full[1].toLowerCase()}` : null;
}

export function hexToRgb(hex) {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

export function rgbToHsv(r, g, b) {
  const rr = Math.min(255, Math.max(0, Number(r))) / 255;
  const gg = Math.min(255, Math.max(0, Number(g))) / 255;
  const bb = Math.min(255, Math.max(0, Number(b))) / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rr) h = ((gg - bb) / d) % 6;
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s: s * 100, v: max * 100 };
}

export function hsvToRgb(h, s, v) {
  const hh = (((Number(h) % 360) + 360) % 360) / 60;
  const ss = Math.min(100, Math.max(0, Number(s))) / 100;
  const vv = Math.min(100, Math.max(0, Number(v))) / 100;
  const c = vv * ss;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = vv - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hh < 1) [rp, gp, bp] = [c, x, 0];
  else if (hh < 2) [rp, gp, bp] = [x, c, 0];
  else if (hh < 3) [rp, gp, bp] = [0, c, x];
  else if (hh < 4) [rp, gp, bp] = [0, x, c];
  else if (hh < 5) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function rgbToHex(r, g, b) {
  const toHex = (n) => Math.min(255, Math.max(0, Math.round(Number(n) || 0))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hsvToHex(h, s, v) {
  const { r, g, b } = hsvToRgb(h, s, v);
  return rgbToHex(r, g, b);
}

export class WtsColorPicker extends HTMLElementBase {
  static get observedAttributes() {
    return ['value', 'name', 'label', 'locale', 'disabled'];
  }

  constructor() {
    super();
    this._built = false;
    this._value = '#bd93f9';
    this._hsv = { h: 0, s: 0, v: 0 };
    this._open = false;
    this._uid = `wts-color-${++pickerCounter}`;
    this._reflecting = false;
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
    this._reposition = this._reposition.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    this.classList.add('wts-color-picker');
    const initial = normalizeHexColor(this.getAttribute('value')) ?? '#bd93f9';
    this._setValueInternal(initial, false);

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'wts-color-trigger';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    const swatch = document.createElement('span');
    swatch.className = 'wts-color-swatch';
    swatch.setAttribute('aria-hidden', 'true');
    trigger.append(swatch);

    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.className = 'wts-color-value';
    if (this.getAttribute('name')) hidden.name = this.getAttribute('name');

    this.replaceChildren(trigger, hidden);
    this._trigger = trigger;
    this._hidden = hidden;
    trigger.disabled = this._isDisabled();
    this._applyLocale();
    trigger.addEventListener('click', () => {
      if (this._isDisabled()) return;
      if (this._open) this.close();
      else this.open();
    });
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLocale());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    if (this._open) this.close(false);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._built || this._reflecting) return;
    if (name === 'value') {
      const normalized = normalizeHexColor(newValue);
      if (normalized) this._setValueInternal(normalized, false);
    } else if (name === 'name') {
      if (this._hidden) this._hidden.name = newValue ?? '';
    } else if (name === 'disabled') {
      if (this._trigger) this._trigger.disabled = this._isDisabled();
    } else if (name === 'label' || name === 'locale') {
      this._applyLocale();
    }
  }

  get value() {
    return this._value;
  }

  set value(next) {
    const normalized = normalizeHexColor(next);
    if (!normalized) return;
    this._setValueInternal(normalized, true);
    if (this._built) {
      this._reflecting = true;
      this.setAttribute('value', normalized);
      this._reflecting = false;
    }
  }

  _isDisabled() {
    return this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false';
  }

  _setValueInternal(hex, emit) {
    this._value = hex;
    const rgb = hexToRgb(hex);
    this._hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    this.style.setProperty('--wts-picker-color', hex);
    if (this._hidden) this._hidden.value = hex;
    if (this._swatch) this._swatch.style.setProperty('--wts-picker-color', hex);
    if (this._panel) this._syncControls();
    if (emit) {
      const detail = { value: hex };
      this.dispatchEvent(new CustomEvent('input', { bubbles: true, detail }));
      this.dispatchEvent(new CustomEvent('change', { bubbles: true, detail }));
      this.dispatchEvent(new CustomEvent('wts-color-change', { bubbles: true, detail }));
    }
  }

  _applyLocale() {
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const label = this.getAttribute('label') || strings['color.label'];
    if (this._trigger) this._trigger.setAttribute('aria-label', label);
    if (this._panel) {
      this._panel.setAttribute('aria-label', label);
      if (this._area) this._area.setAttribute('aria-label', strings['color.area']);
      if (this._hue) this._hue.setAttribute('aria-label', strings['color.hue']);
      if (this._hex) this._hex.setAttribute('aria-label', strings['color.hex']);
      if (this._presetWrap) this._presetWrap.setAttribute('aria-label', strings['color.presets']);
      if (this._closeBtn) this._closeBtn.textContent = strings['color.close'];
    }
  }

  _buildPanel() {
    const panel = document.createElement('div');
    panel.className = 'wts-color-popover';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.id = `${this._uid}-panel`;

    const area = document.createElement('div');
    area.className = 'wts-color-area';
    area.tabIndex = 0;
    area.setAttribute('role', 'slider');
    area.setAttribute('aria-valuemin', '0');
    area.setAttribute('aria-valuemax', '100');
    const thumb = document.createElement('span');
    thumb.className = 'wts-color-area-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    area.append(thumb);

    const row = document.createElement('div');
    row.className = 'wts-color-row';
    const hue = document.createElement('input');
    hue.type = 'range';
    hue.className = 'wts-color-hue';
    hue.min = '0';
    hue.max = '360';
    hue.step = '1';
    const hex = document.createElement('input');
    hex.type = 'text';
    hex.className = 'wts-input wts-color-hex';
    hex.maxLength = 7;
    hex.spellcheck = false;
    hex.autocomplete = 'off';
    row.append(hue, hex);

    const presetWrap = document.createElement('div');
    presetWrap.className = 'wts-color-presets';
    presetWrap.setAttribute('role', 'group');
    for (const color of PRESETS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wts-color-preset';
      button.dataset.color = color;
      button.style.setProperty('--wts-picker-color', color);
      button.setAttribute('aria-label', color);
      presetWrap.append(button);
    }

    const actions = document.createElement('div');
    actions.className = 'wts-color-actions';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'wts-btn wts-btn-sm';
    closeBtn.addEventListener('click', () => this.close());
    actions.append(closeBtn);

    panel.append(area, row, presetWrap, actions);
    document.body.append(panel);
    this._panel = panel;
    this._area = area;
    this._areaThumb = thumb;
    this._hue = hue;
    this._hex = hex;
    this._presetWrap = presetWrap;
    this._closeBtn = closeBtn;

    const updateFromPointer = (event) => {
      const rect = area.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      this._hsv = {
        ...this._hsv,
        s: x * 100,
        v: (1 - y) * 100,
      };
      this._setValueInternal(hsvToHex(this._hsv.h, this._hsv.s, this._hsv.v), false);
      this._syncControls(false);
    };
    let dragging = false;
    area.addEventListener('pointerdown', (event) => {
      dragging = true;
      area.setPointerCapture?.(event.pointerId);
      updateFromPointer(event);
      event.preventDefault();
    });
    area.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      updateFromPointer(event);
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      this._emitChange();
    };
    area.addEventListener('pointerup', endDrag);
    area.addEventListener('pointercancel', endDrag);
    area.addEventListener('keydown', (event) => {
      let { s, v } = this._hsv;
      const step = event.shiftKey ? 10 : 2;
      if (event.key === 'ArrowLeft') s -= step;
      else if (event.key === 'ArrowRight') s += step;
      else if (event.key === 'ArrowUp') v += step;
      else if (event.key === 'ArrowDown') v -= step;
      else return;
      event.preventDefault();
      this._hsv = { ...this._hsv, s: Math.min(100, Math.max(0, s)), v: Math.min(100, Math.max(0, v)) };
      this._setValueInternal(hsvToHex(this._hsv.h, this._hsv.s, this._hsv.v), false);
      this._syncControls(false);
      this._emitChange();
    });

    hue.addEventListener('input', () => {
      this._hsv = { ...this._hsv, h: Number(hue.value) || 0 };
      this._setValueInternal(hsvToHex(this._hsv.h, this._hsv.s, this._hsv.v), false);
      this._syncControls(false);
    });
    hue.addEventListener('change', () => this._emitChange());

    hex.addEventListener('change', () => {
      const normalized = normalizeHexColor(hex.value);
      if (normalized) {
        this._setValueInternal(normalized, false);
        this._syncControls();
        this._emitChange();
      } else {
        hex.value = this._value;
      }
    });
    hex.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        hex.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    presetWrap.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target.closest('.wts-color-preset') : null;
      if (!target) return;
      this._setValueInternal(normalizeHexColor(target.dataset.color) ?? this._value, false);
      this._syncControls();
      this._emitChange();
    });

    this._syncControls();
  }

  _emitChange() {
    const value = this._value;
    const detail = { value };
    this.dispatchEvent(new CustomEvent('input', { bubbles: true, detail }));
    this.dispatchEvent(new CustomEvent('change', { bubbles: true, detail }));
    this.dispatchEvent(new CustomEvent('wts-color-change', { bubbles: true, detail }));
  }

  _syncControls(updateHexInput = true) {
    if (!this._panel) return;
    const { h, s, v } = this._hsv;
    this._panel.style.setProperty('--wts-picker-hue', String(h));
    this._areaThumb.style.left = `${s}%`;
    this._areaThumb.style.top = `${100 - v}%`;
    this._hue.value = String(Math.round(h));
    if (updateHexInput || document.activeElement !== this._hex) this._hex.value = this._value;
    this._area.setAttribute('aria-valuenow', String(Math.round(s)));
    this._area.setAttribute('aria-valuetext', `${this._value}, ${Math.round(s)}%, ${Math.round(v)}%`);
  }

  _reposition() {
    if (!this._open || !this._panel || !this._trigger) return;
    const rect = this._panel.getBoundingClientRect();
    const pos = computeTooltipPosition(
      this._trigger.getBoundingClientRect(),
      { width: rect.width, height: rect.height },
      'bottom',
      { width: window.innerWidth, height: window.innerHeight },
      8,
      8
    );
    this._panel.style.left = `${Math.round(pos.x)}px`;
    this._panel.style.top = `${Math.round(pos.y)}px`;
  }

  open() {
    if (!this._built || this._isDisabled()) return;
    if (!this._panel) this._buildPanel();
    if (this._open) return;
    this._open = true;
    this._panel.hidden = false;
    this._panel.classList.add('is-open');
    this._trigger.setAttribute('aria-expanded', 'true');
    this._applyLocale();
    this._reposition();
    requestAnimationFrame(() => {
      this._reposition();
      this._area?.focus?.({ preventScroll: true });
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
    this._trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', this._onPointerDown, true);
    document.removeEventListener('keydown', this._onKeydown);
    window.removeEventListener('resize', this._reposition);
    window.removeEventListener('scroll', this._reposition, true);
    if (restoreFocus && this._trigger) this._trigger.focus();
  }

  _onPointerDown(event) {
    if (!this._open) return;
    const target = event.target;
    if (target instanceof Node && (this._panel.contains(target) || this._trigger.contains(target))) return;
    this.close(false);
  }

  _onKeydown(event) {
    if (event.key !== 'Escape' || !this._open) return;
    event.preventDefault();
    this.close();
  }
}

export function registerWtsColorPicker() {
  if (globalThis.customElements && !customElements.get('wts-color-picker')) {
    customElements.define('wts-color-picker', WtsColorPicker);
  }
}

registerWtsColorPicker();
