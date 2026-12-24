/*
 * wts-ui <wts-infinite-scroll> — small scroll container that emits
 * wts-load-more when the bottom sentinel is near. It is local/offline only;
 * the app fetches/indexes content and calls addItems() / setLoading() / setComplete().
 *
 * Attributes: loading, complete, locale, root-margin (px, default 80)
 * Methods: addItems(...nodes), setLoading(bool), setComplete(bool), refresh()
 * Events: wts-load-more
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};

export class WtsInfiniteScroll extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'loading', 'complete'];
  }

  constructor() {
    super();
    this._built = false;
    this._sent = false;
    this._onScroll = () => this._scheduleCheck();
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    if (!this.hasAttribute('role')) this.setAttribute('role', 'feed');

    const children = [...this.childNodes];
    const items = document.createElement('div');
    items.className = 'wts-infinite-items';
    items.append(...children);

    const sentinel = document.createElement('div');
    sentinel.className = 'wts-infinite-sentinel';
    sentinel.setAttribute('aria-hidden', 'true');
    const spinner = document.createElement('span');
    spinner.className = 'wts-spinner';
    const label = document.createElement('span');
    label.className = 'wts-infinite-label';
    sentinel.append(spinner, label);

    this.append(items, sentinel);
    this._items = items;
    this._sentinel = sentinel;
    this._label = label;
    this._applyLocale();
    this._syncBusy();
    this.addEventListener('scroll', this._onScroll, { passive: true });
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLocale());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    this.removeEventListener('scroll', this._onScroll);
    if (this._raf) cancelAnimationFrame(this._raf);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._built) return;
    if (name === 'locale') this._applyLocale();
    if (name === 'loading') {
      this._syncBusy();
      if (!this.hasAttribute('loading')) {
        this._sent = false;
        this._scheduleCheck();
      }
    }
    if (name === 'complete') {
      this._syncBusy();
      if (!this.hasAttribute('complete')) {
        this._sent = false;
        this._scheduleCheck();
      }
    }
  }

  _applyLocale() {
    if (!this._label) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    this._label.textContent = strings['infinite.loading'];
  }

  _syncBusy() {
    const busy = this.hasAttribute('loading');
    this.setAttribute('aria-busy', busy ? 'true' : 'false');
  }

  addItems(...nodes) {
    if (!this._items) return;
    this._items.append(...nodes);
    if (!this.hasAttribute('loading') && !this.hasAttribute('complete')) {
      this._sent = false;
      this._scheduleCheck();
    }
  }

  setLoading(value) {
    if (value) this.setAttribute('loading', '');
    else this.removeAttribute('loading');
  }

  setComplete(value) {
    if (value) this.setAttribute('complete', '');
    else this.removeAttribute('complete');
  }

  refresh() {
    this._sent = false;
    this._check();
  }

  _scheduleCheck() {
    if (this._raf) return;
    if (typeof requestAnimationFrame !== 'function') {
      this._check();
      return;
    }
    this._raf = requestAnimationFrame(() => {
      this._raf = null;
      this._check();
    });
  }

  _check() {
    if (!this._built || this.hasAttribute('loading') || this.hasAttribute('complete') || this._sent) {
      return;
    }
    const host = this.getBoundingClientRect();
    if (host.height === 0) return;
    const sentinel = this._sentinel.getBoundingClientRect();
    const margin = Number(this.getAttribute('root-margin') ?? 80) || 0;
    if (sentinel.top <= host.bottom + margin) {
      this._sent = true;
      this.dispatchEvent(new CustomEvent('wts-load-more', { bubbles: true }));
    }
  }
}

export function registerWtsInfiniteScroll() {
  if (globalThis.customElements && !customElements.get('wts-infinite-scroll')) {
    customElements.define('wts-infinite-scroll', WtsInfiniteScroll);
  }
}

registerWtsInfiniteScroll();
