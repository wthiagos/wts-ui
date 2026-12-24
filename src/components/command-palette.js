/*
 * wts-ui <wts-command-palette> — command/search panel (cmdk-style) with
 * keyboard navigation. Set palette.items = [{ value, label, hint, group }].
 * Attributes: placeholder, empty-label, shortcut (e.g. "k" for Ctrl/Cmd+K), locale.
 * Event: wts-command with detail { value, label, item }.
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
let commandCounter = 0;

export function filterCommandItems(items, query) {
  const list = Array.isArray(items) ? items : [];
  const needle = String(query ?? '').trim().toLowerCase();
  if (!needle) return list.slice();
  return list.filter((item) => {
    const haystack = [
      item?.label,
      item?.hint,
      item?.group,
      item?.value,
      item?.keywords,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return needle.split(/\s+/).every((word) => haystack.includes(word));
  });
}

function searchIcon() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const circle = document.createElementNS(NS, 'circle');
  circle.setAttribute('cx', '11');
  circle.setAttribute('cy', '11');
  circle.setAttribute('r', '6');
  const line = document.createElementNS(NS, 'path');
  line.setAttribute('d', 'M20 20l-4.2-4.2');
  svg.append(circle, line);
  return svg;
}

export class WtsCommandPalette extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'placeholder', 'empty-label', 'label'];
  }

  constructor() {
    super();
    this._built = false;
    this._items = [];
    this._filtered = [];
    this._query = '';
    this._active = 0;
    this._uid = `wts-command-${++commandCounter}`;
    this._onShortcut = this._onShortcut.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;

    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    const placeholder = this.getAttribute('placeholder') || strings['command.placeholder'];
    const emptyLabel = this.getAttribute('empty-label') || strings['command.empty'];

    const dialog = document.createElement('dialog');
    dialog.className = 'wts-dialog wts-command';
    dialog.setAttribute('aria-label', this.getAttribute('label') || strings['command.label']);

    const shell = document.createElement('div');
    shell.className = 'wts-command-shell';

    const inputRow = document.createElement('div');
    inputRow.className = 'wts-command-input-row';
    const icon = document.createElement('span');
    icon.className = 'wts-icon';
    icon.append(searchIcon());

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'wts-command-input';
    input.placeholder = placeholder;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', `${this._uid}-list`);

    const kbd = document.createElement('kbd');
    kbd.className = 'wts-command-kbd';
    kbd.textContent = 'Esc';

    inputRow.append(icon, input, kbd);

    const list = document.createElement('div');
    list.className = 'wts-command-list';
    list.id = `${this._uid}-list`;
    list.setAttribute('role', 'listbox');
    input.setAttribute('aria-controls', list.id);

    shell.append(inputRow, list);
    dialog.append(shell);
    this.append(dialog);

    this._dialog = dialog;
    this._input = input;
    this._list = list;
    this._emptyLabel = emptyLabel;

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) this.close();
    });
    input.addEventListener('input', () => {
      this._query = input.value;
      this._active = 0;
      this._render();
    });
    input.addEventListener('keydown', (event) => this._onKeydown(event));
    list.addEventListener('click', (event) => {
      const target = event.target instanceof Element
        ? event.target.closest('[data-wts-command-index]')
        : null;
      if (!target) return;
      const index = Number(target.getAttribute('data-wts-command-index'));
      if (Number.isInteger(index)) this._select(index);
    });

    if (this.getAttribute('shortcut')) {
      document.addEventListener('keydown', this._onShortcut);
    }
    dialog.addEventListener('close', () => {
      this._input?.setAttribute('aria-expanded', 'false');
      this.dispatchEvent(new CustomEvent('wts-command-close', { bubbles: true }));
    });
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLocale());
    this._render();
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    document.removeEventListener('keydown', this._onShortcut);
  }

  attributeChangedCallback() {
    if (this._built) this._applyLocale();
  }

  _applyLocale() {
    if (!this._dialog || !this._input) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    this._input.placeholder = this.getAttribute('placeholder') || strings['command.placeholder'];
    this._dialog.setAttribute('aria-label', this.getAttribute('label') || strings['command.label']);
    this._emptyLabel = this.getAttribute('empty-label') || strings['command.empty'];
    const empty = this._list?.querySelector('.wts-command-empty');
    if (empty) empty.textContent = this._emptyLabel;
  }

  get items() {
    return this._items.slice();
  }

  set items(next) {
    this._items = Array.isArray(next) ? next.slice() : [];
    this._active = 0;
    if (this._built) this._render();
  }

  open() {
    if (!this._dialog) return;
    this._query = '';
    if (this._input) this._input.value = '';
    this._active = 0;
    this._render();
    if (typeof this._dialog.showModal === 'function') {
      if (!this._dialog.open) this._dialog.showModal();
    } else {
      this._dialog.setAttribute('open', '');
    }
    this._input?.focus();
    this._input?.setAttribute('aria-expanded', 'true');
    this._applyLocale();
    this.dispatchEvent(new CustomEvent('wts-command-open', { bubbles: true }));
  }

  close() {
    if (!this._dialog) return;
    if (typeof this._dialog.close === 'function') {
      if (this._dialog.open) this._dialog.close();
    } else {
      this._dialog.removeAttribute('open');
      this._input?.setAttribute('aria-expanded', 'false');
    }
  }

  _onShortcut(event) {
    const shortcut = (this.getAttribute('shortcut') ?? '').toLowerCase();
    if (!shortcut) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === shortcut) {
      event.preventDefault();
      this.open();
    }
  }

  _onKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (this._filtered.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this._active = (this._active + 1) % this._filtered.length;
      this._updateActive();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this._active = (this._active - 1 + this._filtered.length) % this._filtered.length;
      this._updateActive();
    } else if (event.key === 'Home') {
      event.preventDefault();
      this._active = 0;
      this._updateActive();
    } else if (event.key === 'End') {
      event.preventDefault();
      this._active = this._filtered.length - 1;
      this._updateActive();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      this._select(this._active);
    }
  }

  _select(index) {
    const item = this._filtered[index];
    if (!item) return;
    this.close();
    this.dispatchEvent(
      new CustomEvent('wts-command', {
        bubbles: true,
        detail: {
          value: item.value ?? item.label,
          label: item.label ?? '',
          item,
        },
      })
    );
  }

  _render() {
    if (!this._list) return;
    this._filtered = filterCommandItems(this._items, this._query);
    if (this._active >= this._filtered.length) {
      this._active = Math.max(0, this._filtered.length - 1);
    }
    this._list.replaceChildren();

    if (this._filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'wts-command-empty';
      empty.textContent = this._emptyLabel;
      this._list.append(empty);
      this._input?.removeAttribute('aria-activedescendant');
      return;
    }

    let currentGroup = null;
    this._filtered.forEach((item, index) => {
      const group = item.group ?? '';
      if (group && group !== currentGroup) {
        currentGroup = group;
        const groupLabel = document.createElement('div');
        groupLabel.className = 'wts-command-group';
        groupLabel.textContent = group;
        this._list.append(groupLabel);
      }
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'wts-command-item';
      option.id = `${this._uid}-opt-${index}`;
      option.dataset.wtsCommandIndex = String(index);
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', index === this._active ? 'true' : 'false');

      const label = document.createElement('span');
      label.textContent = item.label ?? item.value ?? '';
      option.append(label);

      if (item.hint) {
        const hint = document.createElement('span');
        hint.className = 'wts-command-item-hint';
        hint.textContent = item.hint;
        option.append(hint);
      }
      this._list.append(option);
    });

    this._updateActive();
  }

  _updateActive() {
    if (!this._list) return;
    const options = [...this._list.querySelectorAll('[data-wts-command-index]')];
    options.forEach((option, index) => {
      const selected = index === this._active;
      option.setAttribute('aria-selected', selected ? 'true' : 'false');
      if (selected) {
        this._input?.setAttribute('aria-activedescendant', option.id);
        if (typeof option.scrollIntoView === 'function') {
          option.scrollIntoView({ block: 'nearest' });
        }
      }
    });
  }
}

export function registerWtsCommandPalette() {
  if (globalThis.customElements && !customElements.get('wts-command-palette')) {
    customElements.define('wts-command-palette', WtsCommandPalette);
  }
}

registerWtsCommandPalette();
