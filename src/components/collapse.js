/*
 * wts-ui <wts-collapse> — accessible single collapsible section.
 * Markup: <wts-collapse heading="Detalhes" open> ...content... </wts-collapse>
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
let collapseCounter = 0;

export class WtsCollapse extends HTMLElementBase {
  static get observedAttributes() {
    return ['heading', 'open', 'locale'];
  }

  constructor() {
    super();
    this._built = false;
    this._open = false;
    this._uid = `wts-collapse-${++collapseCounter}`;
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    const children = [...this.childNodes];
    this.classList.add('wts-collapse');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'wts-collapse-trigger';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', `${this._uid}-panel`);
    const label = document.createElement('span');
    label.className = 'wts-collapse-label';
    const chevron = document.createElement('span');
    chevron.className = 'wts-collapse-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    trigger.append(label, chevron);

    const panel = document.createElement('div');
    panel.className = 'wts-collapse-panel';
    panel.id = `${this._uid}-panel`;
    panel.append(...children);

    this.replaceChildren(trigger, panel);
    this._trigger = trigger;
    this._panel = panel;
    this._label = label;
    trigger.addEventListener('click', () => this.toggle());
    this._refreshLabel();
    this._syncOpen(this.hasAttribute('open'));
    this._unwatchLocale = watchWtsLocale(this, () => this._refreshLabel());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (!this._built || oldValue === newValue) return;
    if (name === 'heading' || name === 'locale') this._refreshLabel();
    if (name === 'open') this._syncOpen(newValue !== null);
  }

  _refreshLabel() {
    if (!this._label) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    this._label.textContent = this.getAttribute('heading') || strings['collapse.default'];
  }

  _syncOpen(open) {
    this._open = Boolean(open);
    this.classList.toggle('is-open', this._open);
    if (!this._built) return;
    if (this._panel) this._panel.hidden = !this._open;
    if (this._trigger) this._trigger.setAttribute('aria-expanded', this._open ? 'true' : 'false');
  }

  get open() {
    return this._open;
  }

  set open(value) {
    this.toggle(Boolean(value));
  }

  toggle(force) {
    const next = force === undefined ? !this._open : Boolean(force);
    this._syncOpen(next);
    if (next) this.setAttribute('open', '');
    else this.removeAttribute('open');
    this.dispatchEvent(
      new CustomEvent('wts-collapse-change', { bubbles: true, detail: { open: this._open } })
    );
  }
}

export function registerWtsCollapse() {
  if (globalThis.customElements && !customElements.get('wts-collapse')) {
    customElements.define('wts-collapse', WtsCollapse);
  }
}

registerWtsCollapse();
