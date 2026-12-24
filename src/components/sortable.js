/*
 * wts-ui <wts-sortable> — pointer + keyboard reorderable list (vanilla dnd-kit
 * alternative for simple sortable lists). Children become items; a drag handle
 * is added if missing. Emits wts-reorder with { ids, previous }.
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
const SVG_NS = 'http://www.w3.org/2000/svg';

function reducedMotion() {
  return (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function gripIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  for (const [cx, cy] of [[9, 6], [15, 6], [9, 12], [15, 12], [9, 18], [15, 18]]) {
    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', String(cx));
    dot.setAttribute('cy', String(cy));
    dot.setAttribute('r', '1.5');
    svg.append(dot);
  }
  return svg;
}

export class WtsSortable extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'handle-label'];
  }

  constructor() {
    super();
    this._built = false;
    this._drag = null;
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerEnd = this._onPointerEnd.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    if (!this.hasAttribute('role')) this.setAttribute('role', 'list');

    const handleLabel = this._handleLabel();
    for (const item of [...this.children]) {
      item.classList.add('wts-sortable-item');
      item.setAttribute('role', 'listitem');
      let handle = item.querySelector(':scope > .wts-sortable-handle');
      if (!handle) {
        handle = document.createElement('button');
        handle.type = 'button';
        handle.className = 'wts-sortable-handle';
        handle.dataset.wtsAutoHandle = 'true';
        handle.setAttribute('aria-label', handleLabel);
        handle.append(gripIcon());
        item.prepend(handle);
      }
    }

    this._unwatchLocale = watchWtsLocale(this, () => this._refreshHandles());

    this.addEventListener('pointerdown', (event) => {
      const handle = event.target instanceof Element
        ? event.target.closest('.wts-sortable-handle')
        : null;
      if (!handle || !this.contains(handle)) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const item = handle.closest('.wts-sortable-item');
      if (!item || item.parentElement !== this) return;
      event.preventDefault();
      this._beginDrag(item, handle, event);
    });

    this.addEventListener('keydown', (event) => {
      const handle = event.target instanceof Element
        ? event.target.closest('.wts-sortable-handle')
        : null;
      if (!handle) return;
      const item = handle.closest('.wts-sortable-item');
      if (!item || item.parentElement !== this) return;
      if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const before = this._order();
      const items = [...this.children];
      const index = items.indexOf(item);
      if (event.key === 'ArrowUp' && index > 0) {
        this._withFlip(() => this.insertBefore(item, items[index - 1]));
      } else if (event.key === 'ArrowDown' && index < items.length - 1) {
        this._withFlip(() => this.insertBefore(item, items[index + 1].nextSibling));
      } else if (event.key === 'Home') {
        this._withFlip(() => this.prepend(item));
      } else if (event.key === 'End') {
        this._withFlip(() => this.append(item));
      }
      handle.focus();
      const ids = this._order();
      if (ids.join('|') !== before.join('|')) this._emitReorder(ids, before);
    });
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
  }

  attributeChangedCallback() {
    if (this._built) this._refreshHandles();
  }

  _handleLabel() {
    return this.getAttribute('handle-label') || getStrings(this.getAttribute('locale') ?? undefined)['sortable.handle'];
  }

  _refreshHandles() {
    const label = this._handleLabel();
    this.querySelectorAll('[data-wts-auto-handle="true"]').forEach((handle) => {
      handle.setAttribute('aria-label', label);
    });
  }

  _order() {
    return [...this.children]
      .filter((item) => item.classList.contains('wts-sortable-item'))
      .map((item, index) => item.dataset.id ?? String(index));
  }

  _beginDrag(item, handle, event) {
    this._drag = {
      item,
      handle,
      pointerId: event.pointerId,
      before: this._order(),
    };
    item.classList.add('is-dragging');
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort.
    }
    document.addEventListener('pointermove', this._onPointerMove);
    document.addEventListener('pointerup', this._onPointerEnd);
    document.addEventListener('pointercancel', this._onPointerEnd);
  }

  _withFlip(mutator, exclude = null) {
    if (typeof this.animate !== 'function' && typeof Element === 'undefined') {
      mutator();
      return;
    }
    const items = [...this.children].filter((child) =>
      child.classList.contains('wts-sortable-item')
    );
    const before = new Map(items.map((item) => [item, item.getBoundingClientRect()]));
    mutator();
    if (reducedMotion()) return;

    for (const item of items) {
      if (item === exclude) continue;
      const first = before.get(item);
      if (!first || typeof item.animate !== 'function') continue;
      const last = item.getBoundingClientRect();
      const delta = first.top - last.top;
      if (Math.abs(delta) < 1) continue;
      item.getAnimations?.()
        .filter((animation) => animation.id === 'wts-sortable-flip')
        .forEach((animation) => animation.cancel());
      const animation = item.animate(
        [
          { transform: `translateY(${delta}px)` },
          { transform: 'translateY(0)' },
        ],
        { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
      animation.id = 'wts-sortable-flip';
    }
  }

  _onPointerMove(event) {
    const drag = this._drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    event.preventDefault();
    const { item } = drag;
    const y = event.clientY;
    const siblings = [...this.children].filter(
      (child) => child !== item && child.classList.contains('wts-sortable-item')
    );
    let reference = null;
    for (const sibling of siblings) {
      const rect = sibling.getBoundingClientRect();
      if (y < rect.top + rect.height / 2) {
        if (item.nextElementSibling !== sibling) reference = sibling;
        break;
      }
    }
    if (reference) {
      this._withFlip(() => this.insertBefore(item, reference), item);
    } else if (siblings.length > 0) {
      const last = siblings[siblings.length - 1];
      if (item.previousElementSibling !== last) {
        this._withFlip(() => this.append(item), item);
      }
    }
  }

  _onPointerEnd(event) {
    const drag = this._drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this._drag = null;
    drag.item.classList.remove('is-dragging');
    try {
      drag.handle.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if capture was already released.
    }
    document.removeEventListener('pointermove', this._onPointerMove);
    document.removeEventListener('pointerup', this._onPointerEnd);
    document.removeEventListener('pointercancel', this._onPointerEnd);
    const ids = this._order();
    if (ids.join('|') !== drag.before.join('|')) this._emitReorder(ids, drag.before);
  }

  _emitReorder(ids, previous) {
    this.dispatchEvent(
      new CustomEvent('wts-reorder', {
        bubbles: true,
        detail: { ids, previous },
      })
    );
  }
}

export function registerWtsSortable() {
  if (globalThis.customElements && !customElements.get('wts-sortable')) {
    customElements.define('wts-sortable', WtsSortable);
  }
}

registerWtsSortable();
