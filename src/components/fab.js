/*
 * wts-ui <wts-fab label="Actions" raised> — floating action button that
 * expands its child action buttons on click. Children should be buttons with
 * class "wts-fab-action" and data-label for the hover/focus label.
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
const SVG_NS = 'http://www.w3.org/2000/svg';
let fabCounter = 0;

function plusIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', 'M12 5v14M5 12h14');
  svg.append(p);
  return svg;
}

export class WtsFab extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'label'];
  }

  constructor() {
    super();
    this._built = false;
    this._open = false;
    this._onDocumentClick = this._onDocumentClick.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;

    const existing = [...this.children];
    const label = this.getAttribute('label') || getStrings(this.getAttribute('locale') ?? undefined)['fab.label'];
    const actions = document.createElement('div');
    actions.className = 'wts-fab-actions';
    actions.id = `wts-fab-actions-${++fabCounter}`;
    for (const child of existing) {
      if (child instanceof HTMLElement) {
        child.classList.add('wts-fab-action');
        if (!child.hasAttribute('aria-label') && child.dataset.label) {
          child.setAttribute('aria-label', child.dataset.label);
        }
      }
      actions.append(child);
    }

    actions.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('.wts-fab-action')) {
        this.close();
      }
    });

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'wts-fab-trigger';
    trigger.setAttribute('aria-label', label);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', actions.id);
    const triggerIcon = document.createElement('span');
    triggerIcon.className = 'wts-icon';
    triggerIcon.setAttribute('aria-hidden', 'true');
    triggerIcon.append(plusIcon());
    trigger.append(triggerIcon);

    this.append(actions, trigger);
    this._trigger = trigger;
    this._actions = actions;
    this._layoutActions();

    trigger.addEventListener('click', () => this.toggle());
    this.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this._open) {
        event.preventDefault();
        this.close();
        this._trigger?.focus();
      }
    });
    this._unwatchLocale = watchWtsLocale(this, () => this._refreshLabel());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    document.removeEventListener('click', this._onDocumentClick);
    document.removeEventListener('keydown', this._onKeydown);
  }

  attributeChangedCallback(name) {
    if (this._built && (name === 'label' || name === 'locale')) this._refreshLabel();
  }

  _refreshLabel() {
    if (!this._trigger) return;
    const label = this.getAttribute('label') || getStrings(this.getAttribute('locale') ?? undefined)['fab.label'];
    this._trigger.setAttribute('aria-label', label);
  }

  open() {
    if (this._open) return;
    this._layoutActions();
    this._open = true;
    this.classList.add('is-open');
    this._trigger?.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', this._onDocumentClick);
    document.addEventListener('keydown', this._onKeydown);
    this.dispatchEvent(new CustomEvent('wts-fab-open', { bubbles: true }));
  }

  _layoutActions() {
    if (!this._actions) return;
    const actions = [...this._actions.children].filter((child) =>
      child.classList?.contains('wts-fab-action')
    );
    const count = actions.length;
    const radius = 82;
    actions.forEach((action, index) => {
      const angle = count <= 1 ? 0 : (Math.PI / 2) * (index / (count - 1));
      const x = -Math.sin(angle) * radius;
      const y = -Math.cos(angle) * radius;
      action.style.setProperty('--wts-fab-x', `${x.toFixed(1)}px`);
      action.style.setProperty('--wts-fab-y', `${y.toFixed(1)}px`);
    });
  }

  close() {
    if (!this._open) return;
    this._open = false;
    this.classList.remove('is-open');
    this._trigger?.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', this._onDocumentClick);
    document.removeEventListener('keydown', this._onKeydown);
    this.dispatchEvent(new CustomEvent('wts-fab-close', { bubbles: true }));
  }

  toggle() {
    if (this._open) this.close();
    else this.open();
  }

  _onDocumentClick(event) {
    if (!this._open) return;
    if (event.target instanceof Node && !this.contains(event.target)) this.close();
  }

  _onKeydown(event) {
    if (event.key === 'Escape' && this._open) {
      this.close();
      this._trigger?.focus();
    }
  }
}

export function registerWtsFab() {
  if (globalThis.customElements && !customElements.get('wts-fab')) {
    customElements.define('wts-fab', WtsFab);
  }
}

registerWtsFab();
