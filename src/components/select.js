/*
 * wts-ui <wts-select> — styled, accessible single-select combobox.
 * Unlike <wts-autocomplete> this is a strict select: only items from the list
 * can be chosen. Supports static <option> children or the items property.
 *
 * Attributes: label, name, value, disabled, locale
 * Properties: items = string[] | [{ value, label }]
 * Events: change (bubbles), wts-select ({ value, label, item })
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
const SVG_NS = 'http://www.w3.org/2000/svg';
let selectCounter = 0;

function normalizeSelectItems(items) {
  if (!Array.isArray(items)) return [];
  const out = [];
  for (const raw of items) {
    if (raw === null || raw === undefined) continue;
    if (typeof raw === 'string' || typeof raw === 'number') {
      const text = String(raw);
      if (text.trim() !== '') out.push({ value: text, label: text });
      continue;
    }
    const value = raw.value ?? raw.label ?? '';
    const label = raw.label ?? raw.value ?? '';
    if (value === '' && label === '') continue;
    out.push({ ...raw, value: String(value), label: String(label) });
  }
  return out;
}

function chevronIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M6 9l6 6 6-6');
  svg.append(path);
  return svg;
}

export class WtsSelect extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'label', 'disabled', 'name', 'value'];
  }

  constructor() {
    super();
    this._built = false;
    this._items = [];
    this._selected = null;
    this._active = -1;
    this._open = false;
    this._pointerPress = null;
    this._suppressOptionClick = false;
    this._uid = `wts-select-${++selectCounter}`;
    this._onDocumentPointer = this._onDocumentPointer.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;

    const optionChildren = [...this.children].filter((child) => child.tagName === 'OPTION');
    if (optionChildren.length > 0) {
      this._items = optionChildren.map((option) => ({
        value: option.value || option.textContent.trim(),
        label: option.textContent.trim(),
      }));
      const selectedOption = optionChildren.find((option) => option.hasAttribute('selected'));
      if (selectedOption) {
        this._selected =
          this._items.find((item) => item.value === selectedOption.value) ?? this._items[0] ?? null;
      }
      for (const option of optionChildren) option.remove();
    }

    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');

    const label = document.createElement('span');
    label.className = 'wts-label wts-select-label';
    label.id = `${this._uid}-label`;
    label.hidden = !this.hasAttribute('label');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'wts-select-trigger';
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const valueEl = document.createElement('span');
    valueEl.className = 'wts-select-value';

    const chevron = document.createElement('span');
    chevron.className = 'wts-icon wts-select-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.append(chevronIcon());

    trigger.append(valueEl, chevron);

    const panel = document.createElement('div');
    panel.className = 'wts-select-panel';
    panel.id = `${this._uid}-list`;
    panel.setAttribute('role', 'listbox');
    panel.hidden = true;
    trigger.setAttribute('aria-controls', panel.id);

    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.className = 'wts-select-value-input';
    if (this.getAttribute('name')) hidden.name = this.getAttribute('name');

    this.replaceChildren(label, trigger, panel, hidden);
    this._labelEl = label;
    this._trigger = trigger;
    this._valueEl = valueEl;
    this._panel = panel;
    this._hidden = hidden;

    const initialValue = this.getAttribute('value');
    if (initialValue && !this._selected) {
      this._selected = this._items.find((item) => item.value === initialValue) ?? null;
    }
    if (!this._selected && this._items.length > 0 && !initialValue) {
      // Keep placeholder empty until an item is chosen (select may be optional).
      this._selected = null;
    }

    trigger.addEventListener('click', () => this._toggle());
    trigger.addEventListener('keydown', (event) => this._onKeydown(event));
    trigger.addEventListener('blur', () => {
      setTimeout(() => {
        if (this._open && !this.contains(document.activeElement)) this._close();
      }, 120);
    });
    panel.addEventListener('pointerdown', (event) => {
      const option = event.target instanceof Element ? event.target.closest('.wts-select-option') : null;
      if (!option) {
        this._pointerPress = null;
        return;
      }
      this._suppressOptionClick = false;
      this._pointerPress = { x: event.clientX, y: event.clientY };
    });
    panel.addEventListener('pointermove', (event) => {
      if (!this._pointerPress) return;
      const dx = event.clientX - this._pointerPress.x;
      const dy = event.clientY - this._pointerPress.y;
      if (Math.hypot(dx, dy) > 8) {
        this._pointerPress = null;
        this._suppressOptionClick = true;
      }
    });
    panel.addEventListener('pointerup', () => {
      this._pointerPress = null;
    });
    panel.addEventListener('pointercancel', () => {
      if (!this._pointerPress) return;
      this._pointerPress = null;
      this._suppressOptionClick = true;
    });
    panel.addEventListener(
      'scroll',
      () => {
        if (!this._pointerPress) return;
        this._pointerPress = null;
        this._suppressOptionClick = true;
      },
      true
    );
    panel.addEventListener('click', (event) => {
      if (!this._open) return;
      if (this._suppressOptionClick) {
        this._suppressOptionClick = false;
        return;
      }
      const option = event.target instanceof Element ? event.target.closest('.wts-select-option') : null;
      if (!option) return;
      const index = Number(option.dataset.index);
      if (Number.isInteger(index)) this._select(index);
    });

    this._applyLocale();
    this._syncDisabled();
    this._syncValue();
    this._renderList();
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLocale());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    document.removeEventListener('pointerdown', this._onDocumentPointer);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._built) return;
    if (name === 'label') {
      this._labelEl.hidden = !newValue;
      this._applyLocale();
    } else if (name === 'locale') {
      this._applyLocale();
    } else if (name === 'disabled') {
      this._syncDisabled();
    } else if (name === 'name') {
      this._hidden.name = newValue ?? '';
    } else if (name === 'value') {
      const match = this._items.find((item) => item.value === newValue) ?? null;
      this._selected = match;
      this._syncValue();
      this._renderList();
    }
  }

  get items() {
    return this._items.slice();
  }

  set items(next) {
    const previousValue = this._selected?.value;
    this._items = normalizeSelectItems(next);
    if (previousValue !== undefined) {
      this._selected = this._items.find((item) => item.value === previousValue) ?? null;
    } else {
      const attrValue = this.getAttribute('value');
      this._selected = attrValue ? this._items.find((item) => item.value === attrValue) ?? null : null;
    }
    if (!this._built) return;
    this._syncValue();
    this._renderList();
  }

  get value() {
    return this._selected?.value ?? '';
  }

  set value(next) {
    const text = String(next ?? '');
    if (this._built) {
      this._selected = this._items.find((item) => item.value === text) ?? null;
      this._syncValue();
      this._renderList();
    } else {
      this.setAttribute('value', text);
    }
  }

  open() {
    if (this._open || this._disabled()) return;
    if (this._items.length === 0) return;
    this._open = true;
    this._pointerPress = null;
    this._suppressOptionClick = false;
    this._panel.hidden = false;
    this.classList.add('is-open');
    this._trigger.setAttribute('aria-expanded', 'true');
    this._active = this._selected
      ? Math.max(0, this._items.findIndex((item) => item.value === this._selected.value))
      : 0;
    this._renderList();
    this._updateActive();
    document.addEventListener('pointerdown', this._onDocumentPointer);
    this.dispatchEvent(new CustomEvent('wts-select-open', { bubbles: true }));
  }

  close() {
    this._close();
  }

  _close() {
    if (!this._open) return;
    this._open = false;
    this._panel.hidden = true;
    this.classList.remove('is-open');
    this._trigger.setAttribute('aria-expanded', 'false');
    this._trigger.removeAttribute('aria-activedescendant');
    this._active = -1;
    document.removeEventListener('pointerdown', this._onDocumentPointer);
    this.dispatchEvent(new CustomEvent('wts-select-close', { bubbles: true }));
  }

  _toggle() {
    if (this._open) this._close();
    else this.open();
  }

  _disabled() {
    return this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false';
  }

  _syncDisabled() {
    if (!this._trigger) return;
    const disabled = this._disabled();
    this._trigger.disabled = disabled;
    this._hidden.disabled = disabled;
    if (disabled) this._close();
  }

  _applyLocale() {
    if (!this._trigger || !this._labelEl) return;
    const locale = this.getAttribute('locale') ?? undefined;
    const strings = getStrings(locale);
    const label = this.getAttribute('label') || '';
    this._labelEl.textContent = label || strings['select.label'];
    this._labelEl.hidden = !label;
    this._panel.setAttribute('aria-label', label || strings['select.label']);
    if (label) this._trigger.setAttribute('aria-labelledby', this._labelEl.id);
    else if (this.hasAttribute('aria-label')) this._trigger.setAttribute('aria-label', this.getAttribute('aria-label'));
    else {
      this._trigger.removeAttribute('aria-labelledby');
      if (this.closest?.('label')) this._trigger.removeAttribute('aria-label');
      else this._trigger.setAttribute('aria-label', strings['select.label']);
    }
    this._syncValue();
    this._renderList();
  }

  _syncValue() {
    if (!this._valueEl) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const label = this._selected ? this._selected.label : strings['select.placeholder'];
    this._valueEl.textContent = label;
    this._valueEl.classList.toggle('is-placeholder', !this._selected);
    this._hidden.value = this._selected?.value ?? '';
  }

  _renderList() {
    if (!this._panel) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    this._panel.replaceChildren();
    if (this._items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'wts-select-empty';
      empty.textContent = strings['select.empty'];
      this._panel.append(empty);
      return;
    }
    this._items.forEach((item, index) => {
      const selected = this._selected?.value === item.value;
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'wts-select-option';
      option.id = `${this._uid}-opt-${index}`;
      option.dataset.index = String(index);
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', selected ? 'true' : 'false');
      option.tabIndex = -1;
      option.classList.toggle('is-selected', selected);

      const label = document.createElement('span');
      label.textContent = item.label;
      const check = document.createElement('span');
      check.className = 'wts-select-check';
      check.setAttribute('aria-hidden', 'true');
      option.append(label, check);
      this._panel.append(option);
    });
  }

  _updateActive() {
    if (!this._panel) return;
    const options = [...this._panel.querySelectorAll('.wts-select-option')];
    options.forEach((option, index) => {
      const active = index === this._active;
      option.classList.toggle('is-active', active);
      if (active) {
        this._trigger.setAttribute('aria-activedescendant', option.id);
        if (typeof option.scrollIntoView === 'function') option.scrollIntoView({ block: 'nearest' });
      }
    });
    if (this._active < 0) this._trigger.removeAttribute('aria-activedescendant');
  }

  _onDocumentPointer(event) {
    if (!this._open) return;
    if (event.target instanceof Node && !this.contains(event.target)) this._close();
  }

  _onKeydown(event) {
    if (this._disabled()) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this._open) {
        this.open();
      } else if (this._items.length > 0) {
        this._active = (this._active + 1) % this._items.length;
        this._updateActive();
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this._open) {
        this.open();
        if (this._items.length > 0) {
          this._active = this._items.length - 1;
          this._updateActive();
        }
      } else if (this._items.length > 0) {
        this._active = this._active <= 0 ? this._items.length - 1 : this._active - 1;
        this._updateActive();
      }
    } else if (event.key === 'Home' && this._open) {
      event.preventDefault();
      this._active = 0;
      this._updateActive();
    } else if (event.key === 'End' && this._open) {
      event.preventDefault();
      this._active = this._items.length - 1;
      this._updateActive();
    } else if (event.key === 'Enter' || (event.key === ' ' && !this._open)) {
      event.preventDefault();
      if (this._open && this._active >= 0) this._select(this._active);
      else this.open();
    } else if (event.key === 'Escape' && this._open) {
      event.preventDefault();
      this._close();
    } else if (event.key === 'Tab') {
      this._close();
    }
  }

  _select(index) {
    const item = this._items[index];
    if (!item) return;
    this._selected = item;
    this._syncValue();
    this._renderList();
    this._close();
    this._trigger.focus();
    this.dispatchEvent(new Event('change', { bubbles: true }));
    this.dispatchEvent(
      new CustomEvent('wts-select', {
        bubbles: true,
        detail: { value: item.value, label: item.label, item },
      })
    );
  }
}

export function registerWtsSelect() {
  if (globalThis.customElements && !customElements.get('wts-select')) {
    customElements.define('wts-select', WtsSelect);
  }
}

registerWtsSelect();
