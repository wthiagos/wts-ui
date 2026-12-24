/*
 * wts-ui <wts-sidebar> — right or left sliding panel for complex menus.
 * Markup:
 *   <wts-sidebar id="filters" heading="Filters" side="right"> ...content... </wts-sidebar>
 *   <button data-wts-sidebar-open="filters">Open</button>
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};

let sidebarCounter = 0;

export class WtsSidebar extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'heading', 'label', 'close-label'];
  }

  constructor() {
    super();
    this._built = false;
    this._open = false;
    this._lastFocus = null;
    this._onKeydown = this._onKeydown.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;

    const children = [...this.childNodes];
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const heading = this.getAttribute('heading') || this.getAttribute('label') || strings['sidebar.menu'];
    const closeLabel = this.getAttribute('close-label') || strings['sidebar.close'];
    const panelId = this.id ? `${this.id}-panel` : `wts-sidebar-panel-${++sidebarCounter}`;

    const backdrop = document.createElement('div');
    backdrop.className = 'wts-sidebar-backdrop';
    backdrop.setAttribute('data-wts-sidebar-close', '');

    const panel = document.createElement('aside');
    panel.className = 'wts-sidebar-panel';
    panel.id = panelId;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', heading);
    panel.tabIndex = -1;

    const head = document.createElement('div');
    head.className = 'wts-sidebar-head';

    const title = document.createElement('h2');
    title.className = 'wts-sidebar-title';
    title.textContent = heading;

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'wts-btn wts-btn-icon wts-btn-ghost wts-btn-sm';
    close.setAttribute('data-wts-sidebar-close', '');
    close.setAttribute('aria-label', closeLabel);
    close.textContent = '\u00d7';

    const body = document.createElement('div');
    body.className = 'wts-sidebar-body';
    body.append(...children);

    head.append(title, close);
    panel.append(head, body);
    this.append(backdrop, panel);

    this._panel = panel;
    this._title = title;
    this._close = close;
    this._onCloseClick = () => this.close();
    this.addEventListener('click', (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest('[data-wts-sidebar-close]')) {
        this.close();
      }
    });
    this._refreshLabels();
    this._unwatchLocale = watchWtsLocale(this, () => this._refreshLabels());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    if (this._open) {
      document.documentElement.classList.remove('wts-no-scroll');
      document.removeEventListener('keydown', this._onKeydown);
    }
  }

  attributeChangedCallback() {
    if (this._built) this._refreshLabels();
  }

  _refreshLabels() {
    if (!this._built) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const heading = this.getAttribute('heading') || this.getAttribute('label') || strings['sidebar.menu'];
    const closeLabel = this.getAttribute('close-label') || strings['sidebar.close'];
    if (this._title) this._title.textContent = heading;
    if (this._panel) this._panel.setAttribute('aria-label', heading);
    if (this._close) this._close.setAttribute('aria-label', closeLabel);
  }

  open() {
    if (this._open) return;
    this._open = true;
    this._lastFocus = document.activeElement;
    this.classList.add('is-open');
    document.documentElement.classList.add('wts-no-scroll');
    document.addEventListener('keydown', this._onKeydown);
    const panel = this._panel;
    const first = panel?.querySelector(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    (first ?? panel)?.focus?.();
    this.dispatchEvent(new CustomEvent('wts-sidebar-open', { bubbles: true }));
  }

  close() {
    if (!this._open) return;
    this._open = false;
    this.classList.remove('is-open');
    document.documentElement.classList.remove('wts-no-scroll');
    document.removeEventListener('keydown', this._onKeydown);
    if (this._lastFocus instanceof HTMLElement) this._lastFocus.focus();
    this.dispatchEvent(new CustomEvent('wts-sidebar-close', { bubbles: true }));
  }

  toggle(force) {
    const next = force === undefined ? !this._open : Boolean(force);
    if (next) this.open();
    else this.close();
  }

  _onKeydown(event) {
    if (!this._open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = this._panel;
    if (!panel) return;
    const focusable = [...panel.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter((el) => el.getClientRects().length > 0);
    if (focusable.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}

export function registerWtsSidebar() {
  if (globalThis.customElements && !customElements.get('wts-sidebar')) {
    customElements.define('wts-sidebar', WtsSidebar);
  }
}

registerWtsSidebar();

if (typeof document !== 'undefined') {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest('[data-wts-sidebar-open]');
    if (!trigger) return;
    const id = trigger.getAttribute('data-wts-sidebar-open');
    const sidebar = id ? document.getElementById(id) : null;
    if (sidebar instanceof WtsSidebar) {
      event.preventDefault();
      sidebar.open();
    }
  });
}
