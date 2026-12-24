/*
 * wts-ui <wts-number-flow> — animated number transitions, vanilla version of
 * NumberFlow-style counters. Respects prefers-reduced-motion and keeps digits
 * tabular so layout does not jump.
 */
import { resolveLocale, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};

export function formatNumber(value, options = {}) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return String(value ?? '');

  const {
    format = 'decimal',
    currency = 'BRL',
    locale = 'pt-BR',
    minimumFractionDigits,
    maximumFractionDigits,
  } = options;

  const opts = {};
  if (format === 'currency') {
    opts.style = 'currency';
    opts.currency = currency;
  } else if (format === 'percent') {
    opts.style = 'percent';
  } else if (format === 'compact') {
    opts.notation = 'compact';
    opts.maximumFractionDigits = maximumFractionDigits ?? 1;
  }
  if (minimumFractionDigits !== undefined && minimumFractionDigits !== null) {
    opts.minimumFractionDigits = Number(minimumFractionDigits);
  }
  if (maximumFractionDigits !== undefined && maximumFractionDigits !== null) {
    opts.maximumFractionDigits = Number(maximumFractionDigits);
  }

  try {
    return new Intl.NumberFormat(locale, opts).format(numeric);
  } catch {
    return String(numeric);
  }
}

function prefersReducedMotion() {
  return (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export class WtsNumberFlow extends HTMLElementBase {
  static get observedAttributes() {
    return ['value', 'format', 'currency', 'locale', 'prefix', 'suffix', 'duration'];
  }

  constructor() {
    super();
    this._built = false;
    this._value = null;
    this._frame = null;
    this._reflecting = false;
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    const text = document.createElement('span');
    text.className = 'wts-number-flow-text';
    text.textContent = this._format(0);
    this.append(text);
    this._text = text;
    this._value = this._targetValue();
    this._render(this._value);
    this._unwatchLocale = watchWtsLocale(this, () =>
      this.update(this._targetValue(), { animate: false })
    );
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    if (this._frame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frame);
      this._frame = null;
    }
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (this._reflecting || oldValue === newValue || !this._built) return;
    this.update(this._targetValue(), { animate: name === 'value' });
  }

  get value() {
    return this._targetValue();
  }

  set value(next) {
    const numeric = Number(next);
    if (!Number.isFinite(numeric)) return;
    this.update(numeric, { animate: true });
  }

  update(next, options = {}) {
    const target = Number(next);
    if (!Number.isFinite(target)) return;
    const old = this._value ?? target;
    this._value = target;
    if (this.getAttribute('value') !== String(target)) {
      this._reflecting = true;
      this.setAttribute('value', String(target));
      this._reflecting = false;
    }

    const animate = options.animate !== false;
    if (this._frame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frame);
      this._frame = null;
    }
    if (!animate || old === target || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._render(target);
      return;
    }

    const duration = Math.max(0, Number(this.getAttribute('duration') ?? 500));
    if (duration === 0) {
      this._render(target);
      return;
    }
    const start = performance.now();
    const integer = (this.getAttribute('format') ?? 'decimal') === 'decimal' &&
      Number.isInteger(old) &&
      Number.isInteger(target);
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = old + (target - old) * eased;
      this._render(progress < 1 ? current : target, { integer });
      if (progress < 1) {
        this._frame = requestAnimationFrame(step);
      } else {
        this._frame = null;
        this._pulse();
      }
    };
    this._frame = requestAnimationFrame(step);
  }

  _targetValue() {
    const parsed = Number(this.getAttribute('value') ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  _options(extra = {}) {
    const format = this.getAttribute('format') ?? 'decimal';
    const options = {
      format,
      currency: this.getAttribute('currency') ?? 'BRL',
      locale: this.getAttribute('locale') || resolveLocale(),
      minimumFractionDigits: this.getAttribute('minimum-fraction-digits'),
      maximumFractionDigits: this.getAttribute('maximum-fraction-digits'),
      ...extra,
    };
    if (
      options.maximumFractionDigits === undefined &&
      options.minimumFractionDigits === undefined &&
      format === 'decimal' &&
      extra.integer
    ) {
      options.maximumFractionDigits = 0;
      options.minimumFractionDigits = 0;
    }
    return options;
  }

  _format(value, extra = {}) {
    const formatted = formatNumber(value, this._options(extra));
    return `${this.getAttribute('prefix') ?? ''}${formatted}${this.getAttribute('suffix') ?? ''}`;
  }

  _render(value, extra = {}) {
    if (!this._text) return;
    this._text.textContent = this._format(value, extra);
  }

  _pulse() {
    if (!this._text || typeof this._text.animate !== 'function' || prefersReducedMotion()) return;
    this._text.classList.remove('wts-number-flow-pulse');
    void this._text.offsetWidth;
    this._text.classList.add('wts-number-flow-pulse');
  }
}

export function registerWtsNumberFlow() {
  if (globalThis.customElements && !customElements.get('wts-number-flow')) {
    customElements.define('wts-number-flow', WtsNumberFlow);
  }
}

registerWtsNumberFlow();
