/*
 * wts-ui <wts-collapse> — accessible single collapsible section.
 * Markup: <wts-collapse heading="Detalhes" open> ...content... </wts-collapse>
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
const ANIMATION_DURATION = 300;
const ANIMATION_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';
let collapseCounter = 0;

function prefersReducedMotion() {
  return typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class WtsCollapse extends HTMLElementBase {
  static get observedAttributes() {
    return ['heading', 'open', 'locale'];
  }

  constructor() {
    super();
    this._built = false;
    this._open = false;
    this._panelAnimation = null;
    this._panelToken = 0;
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

    const clip = document.createElement('div');
    clip.className = 'wts-collapse-clip';
    clip.id = `${this._uid}-panel`;
    const panel = document.createElement('div');
    panel.className = 'wts-collapse-panel';
    panel.append(...children);
    clip.append(panel);

    this.replaceChildren(trigger, clip);
    this._trigger = trigger;
    this._panel = clip;
    this._label = label;
    trigger.addEventListener('click', () => this.toggle());
    this._refreshLabel();
    this._syncOpen(this.hasAttribute('open'), { animate: false, force: true });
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

  _syncOpen(open, options = {}) {
    const next = Boolean(open);
    const animate = options.animate !== false;
    const force = options.force === true;
    if (!force && this._built && this._open === next) {
      this.classList.toggle('is-open', next);
      if (this._trigger) this._trigger.setAttribute('aria-expanded', next ? 'true' : 'false');
      return;
    }
    this._open = next;
    this.classList.toggle('is-open', this._open);
    if (this._trigger) this._trigger.setAttribute('aria-expanded', this._open ? 'true' : 'false');
    if (!this._built || !this._panel) return;

    const panel = this._panel;
    const wasHidden = panel.hidden;
    const beforeHeight = wasHidden ? 0 : panel.getBoundingClientRect().height;
    this._panelToken += 1;
    const token = this._panelToken;
    if (this._panelAnimation) {
      this._panelAnimation.cancel();
      this._panelAnimation = null;
    }

    if (this._open) {
      panel.hidden = false;
      if (!animate || prefersReducedMotion()) return;
      const start = wasHidden ? 0 : Math.min(beforeHeight, panel.scrollHeight);
      const target = panel.scrollHeight;
      if (target <= 0) return;
      this._panelAnimation = panel.animate(
        [
          { height: `${start}px`, opacity: start <= 0 ? 0 : 1 },
          { height: `${target}px`, opacity: 1 },
        ],
        { duration: ANIMATION_DURATION, easing: ANIMATION_EASING }
      );
      const active = this._panelAnimation;
      active.finished
        .then(() => {
          if (this._panelToken !== token) return;
          this._panelAnimation = null;
        })
        .catch(() => {});
      return;
    }

    if (wasHidden) return;
    const start = beforeHeight;
    if (!animate || prefersReducedMotion() || start <= 0) {
      panel.hidden = true;
      return;
    }
    this._panelAnimation = panel.animate(
      [
        { height: `${start}px`, opacity: 1 },
        { height: '0px', opacity: 0 },
      ],
      { duration: ANIMATION_DURATION, easing: ANIMATION_EASING }
    );
    const active = this._panelAnimation;
    active.finished
      .then(() => {
        if (this._panelToken !== token) return;
        this._panelAnimation = null;
        if (!this._open) panel.hidden = true;
      })
      .catch(() => {});
  }

  get open() {
    return this._open;
  }

  set open(value) {
    this.toggle(Boolean(value));
  }

  toggle(force) {
    const next = force === undefined ? !this._open : Boolean(force);
    if (next) this.setAttribute('open', '');
    else this.removeAttribute('open');
    this._syncOpen(next);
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
