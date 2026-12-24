/*
 * wts-ui <wts-otp length="6" name="code" label="Code"> — accessible OTP input.
 * Emits wts-complete with { value } when every cell is filled.
 */
import { getStrings, translate, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};

export function sanitizeOtp(value, length = 6) {
  return String(value ?? '').replace(/\D/g, '').slice(0, length);
}

export class WtsOtpInput extends HTMLElementBase {
  static get observedAttributes() {
    return ['disabled', 'length', 'name', 'locale', 'label'];
  }

  constructor() {
    super();
    this._built = false;
    this._cells = [];
    this._completeNotified = false;
    this._autoAria = false;
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;

    const lengthAttr = Number.parseInt(this.getAttribute('length') ?? '6', 10);
    const length = Math.min(8, Math.max(4, Number.isFinite(lengthAttr) ? lengthAttr : 6));
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const label = this.getAttribute('label') || strings['otp.label'];

    this.setAttribute('role', 'group');
    if (!this.hasAttribute('aria-label')) {
      this._autoAria = true;
      this.setAttribute('aria-label', label);
    }

    this._hidden = document.createElement('input');
    this._hidden.type = 'hidden';
    this._hidden.className = 'wts-otp-value';
    if (this.getAttribute('name')) this._hidden.name = this.getAttribute('name');

    const cells = [];
    for (let index = 0; index < length; index += 1) {
      const cell = document.createElement('input');
      cell.type = 'text';
      cell.className = 'wts-otp-cell';
      cell.inputMode = 'numeric';
      cell.pattern = '[0-9]*';
      cell.maxLength = 1;
      cell.autocomplete = index === 0 ? 'one-time-code' : 'off';
      cell.dataset.wtsOtpCell = String(index);
      cell.setAttribute('aria-label', translate(this.getAttribute('locale') ?? undefined, 'otp.digit', { label, index: index + 1, total: length }));

      cell.addEventListener('focus', () => cell.select());
      cell.addEventListener('input', () => this._onInput(index, cell));
      cell.addEventListener('keydown', (event) => this._onKeydown(event, index));
      cell.addEventListener('paste', (event) => this._onPaste(event));
      cells.push(cell);
    }

    this.append(this._hidden, ...cells);
    this._cells = cells;
    this._length = length;
    this._syncDisabled();
    this._applyLocale();
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLocale());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
  }

  _applyLocale() {
    if (!this._cells.length) return;
    const locale = this.getAttribute('locale') ?? undefined;
    const strings = getStrings(locale);
    const label = this.getAttribute('label') || strings['otp.label'];
    if (this._autoAria) this.setAttribute('aria-label', label);
    this._cells.forEach((cell, index) => {
      cell.setAttribute('aria-label', translate(locale, 'otp.digit', {
        label,
        index: index + 1,
        total: this._length,
      }));
    });
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._built) return;
    if (name === 'disabled') this._syncDisabled();
    if (name === 'name' && this._hidden) this._hidden.name = newValue ?? '';
    if (name === 'locale' || name === 'label') this._applyLocale();
  }

  get value() {
    return this._cells.map((cell) => cell.value).join('');
  }

  set value(next) {
    if (!this._cells.length) return;
    const digits = sanitizeOtp(next, this._length);
    this._cells.forEach((cell, index) => {
      cell.value = digits[index] ?? '';
    });
    this._hidden.value = this.value;
    this._completeNotified = this.value.length === this._length;
  }

  clear() {
    this.value = '';
    this._cells[0]?.focus();
  }

  focus() {
    this._cells[0]?.focus();
  }

  _syncDisabled() {
    const disabled = this.hasAttribute('disabled');
    if (this._hidden) this._hidden.disabled = disabled;
    for (const cell of this._cells) cell.disabled = disabled;
  }

  _syncHidden() {
    this._hidden.value = this.value;
  }

  _onInput(index, cell) {
    const digit = sanitizeOtp(cell.value, 1);
    cell.value = digit;
    this._syncHidden();

    if (digit && index < this._length - 1) {
      this._cells[index + 1].focus();
    }

    const complete = this.value.length === this._length;
    if (complete && !this._completeNotified) {
      this._completeNotified = true;
      this.dispatchEvent(
        new CustomEvent('wts-complete', { bubbles: true, composed: true, detail: { value: this.value } })
      );
    } else if (!complete) {
      this._completeNotified = false;
    }
  }

  _onKeydown(event, index) {
    if (event.key === 'Backspace' && !this._cells[index].value && index > 0) {
      event.preventDefault();
      this._cells[index - 1].focus();
      this._cells[index - 1].value = '';
      this._syncHidden();
      this._completeNotified = false;
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this._cells[index - 1].focus();
    } else if (event.key === 'ArrowRight' && index < this._length - 1) {
      event.preventDefault();
      this._cells[index + 1].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      this._cells[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      this._cells[this._length - 1].focus();
    }
  }

  _onPaste(event) {
    event.preventDefault();
    const digits = sanitizeOtp(event.clipboardData?.getData('text') ?? '', this._length);
    if (!digits) return;
    this.value = digits;
    const nextIndex = Math.min(digits.length, this._length - 1);
    this._cells[nextIndex].focus();
    if (digits.length === this._length && !this._completeNotified) {
      this._completeNotified = true;
      this.dispatchEvent(
        new CustomEvent('wts-complete', { bubbles: true, composed: true, detail: { value: this.value } })
      );
    }
  }
}

export function registerWtsOtpInput() {
  if (globalThis.customElements && !customElements.get('wts-otp')) {
    customElements.define('wts-otp', WtsOtpInput);
  }
}

registerWtsOtpInput();
