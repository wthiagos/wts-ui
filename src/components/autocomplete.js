/*
 * wts-ui <wts-autocomplete> — free-text autocomplete by default, with an
 * optional strict combobox mode (`strict`) that only accepts list items.
 * Uses the floating-label field pattern and WAI-ARIA combobox/listbox roles.
 *
 * Attributes: label, name, value, disabled, strict, open-on-focus="false", locale
 * Properties: items = [{ value, label, hint }] | string[]
 * Events: wts-select ({ value, label, item }), wts-invalid ({ text }),
 *         wts-autocomplete-open, wts-autocomplete-close, plus native change.
 */
import { getStrings, translate, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
let autocompleteCounter = 0;

export function normalizeAutocompleteText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizeAutocompleteItems(items) {
  if (!Array.isArray(items)) return [];
  const result = [];
  for (const raw of items) {
    if (raw === null || raw === undefined) continue;
    if (typeof raw === 'string' || typeof raw === 'number') {
      const text = String(raw);
      if (text.trim() !== '') result.push({ value: text, label: text, hint: '' });
      continue;
    }
    const value = raw.value ?? raw.label ?? '';
    const label = raw.label ?? raw.value ?? '';
    if (value === '' && label === '') continue;
    result.push({
      ...raw,
      value: String(value),
      label: String(label),
      hint: raw.hint ? String(raw.hint) : '',
    });
  }
  return result;
}

export function filterAutocompleteItems(items, query) {
  const normalized = normalizeAutocompleteItems(items);
  const needle = normalizeAutocompleteText(query);
  if (!needle) return normalized;
  const words = needle.split(/\s+/).filter(Boolean);
  return normalized.filter((item) => {
    const haystack = normalizeAutocompleteText(
      `${item.label} ${item.value} ${item.hint ?? ''}`
    );
    return words.every((word) => haystack.includes(word));
  });
}

export class WtsAutocomplete extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'label', 'disabled', 'name', 'strict', 'value'];
  }

  constructor() {
    super();
    this._built = false;
    this._items = [];
    this._filtered = [];
    this._active = -1;
    this._open = false;
    this._selected = null;
    this._blurTimer = null;
    this._pickedTimer = null;
    this._pointerPicked = false;
    this._optionEls = [];
    this._uid = `wts-autocomplete-${++autocompleteCounter}`;
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;

    const field = document.createElement('label');
    field.className = 'wts-float-field wts-autocomplete-field';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'wts-input';
    input.placeholder = ' ';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-haspopup', 'listbox');

    const labelEl = document.createElement('span');
    labelEl.className = 'wts-float-label';
    labelEl.id = `${this._uid}-label`;
    input.setAttribute('aria-labelledby', labelEl.id);

    field.append(input, labelEl);

    const panel = document.createElement('div');
    panel.className = 'wts-autocomplete-panel';
    panel.id = `${this._uid}-list`;
    panel.setAttribute('role', 'listbox');
    panel.hidden = true;
    input.setAttribute('aria-controls', panel.id);

    this.append(field, panel);
    this._field = field;
    this._input = input;
    this._labelEl = labelEl;
    this._panel = panel;

    if (this.getAttribute('name')) input.name = this.getAttribute('name');
    if (this.getAttribute('value')) input.value = this.getAttribute('value');

    input.addEventListener('input', () => this._onInput());
    input.addEventListener('focus', () => this._onFocus());
    input.addEventListener('blur', () => this._onBlur());
    input.addEventListener('keydown', (event) => this._onKeydown(event));
    panel.addEventListener('pointerdown', (event) => this._onPanelPointerDown(event));
    panel.addEventListener('click', (event) => this._onPanelClick(event));

    this._applyLocale();
    this._syncDisabled();
    this._unwatchLocale = watchWtsLocale(this, () => {
      this._applyLocale();
      if (this._open) this._renderList();
    });
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    if (this._blurTimer) clearTimeout(this._blurTimer);
    if (this._pickedTimer) clearTimeout(this._pickedTimer);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._built) return;
    if (name === 'label' || name === 'locale') this._applyLocale();
    else if (name === 'disabled') this._syncDisabled();
    else if (name === 'name') this._input.name = newValue ?? '';
    else if (name === 'value') {
      const next = newValue ?? '';
      if (this._input.value !== next) this._input.value = next;
      this._selected = null;
    } else if (name === 'strict' && !this._isStrict()) {
      this._clearInvalid();
    }
  }

  get items() {
    return normalizeAutocompleteItems(this._items);
  }

  set items(next) {
    this._items = normalizeAutocompleteItems(next);
    this._selected = null;
    if (!this._built) return;
    this._closePanel();
  }

  get value() {
    if (this._input) return this._input.value;
    return this.getAttribute('value') ?? '';
  }

  set value(next) {
    const text = String(next ?? '');
    if (this._input) {
      this._input.value = text;
      this._selected = null;
      this._clearInvalid();
    } else {
      this.setAttribute('value', text);
    }
  }

  focus() {
    this._input?.focus();
  }

  _isStrict() {
    return this.hasAttribute('strict') && this.getAttribute('strict') !== 'false';
  }

  _applyLocale() {
    if (!this._input || !this._labelEl || !this._panel) return;
    const locale = this.getAttribute('locale') ?? undefined;
    const strings = getStrings(locale);
    const label = this.getAttribute('label') || strings['autocomplete.label'];
    this._labelEl.textContent = label;
    this._panel.setAttribute('aria-label', translate(locale, 'autocomplete.list', { label }));
    if (this.hasAttribute('aria-label')) {
      this._input.setAttribute('aria-label', this.getAttribute('aria-label'));
    }
  }

  _syncDisabled() {
    if (!this._input) return;
    const disabled = this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false';
    this._input.disabled = disabled;
    if (disabled) this._closePanel();
  }

  _clearInvalid() {
    this._field?.classList.remove('is-invalid');
    this._input?.removeAttribute('aria-invalid');
  }

  _onFocus() {
    if (this._blurTimer) {
      clearTimeout(this._blurTimer);
      this._blurTimer = null;
    }
    if (this._input.disabled) return;
    if (this.getAttribute('open-on-focus') === 'false') return;
    if (this._items.length === 0) return;

    const current = this._input.value.trim();
    const matchesSelected =
      this._selected &&
      normalizeAutocompleteText(this._selected.label) === normalizeAutocompleteText(current);
    const list =
      !current || matchesSelected
        ? this._items.slice()
        : filterAutocompleteItems(this._items, current);
    this._showList(list, -1);
  }

  _onInput() {
    this._selected = null;
    this._clearInvalid();
    const list = filterAutocompleteItems(this._items, this._input.value);
    const active = list.length > 0 ? 0 : -1;
    if (this._items.length === 0) {
      this._closePanel();
      return;
    }
    this._showList(list, active);
  }

  _onBlur() {
    if (this._blurTimer) clearTimeout(this._blurTimer);
    this._blurTimer = setTimeout(() => {
      this._blurTimer = null;
      if (this.contains(document.activeElement)) return;
      this._closePanel();
      if (this._isStrict()) this._validateStrict();
    }, 140);
  }

  _onKeydown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this._open) {
        const list = filterAutocompleteItems(this._items, this._input.value);
        this._showList(list, 0);
      } else if (this._filtered.length > 0) {
        this._active = (this._active + 1) % this._filtered.length;
        this._updateActive();
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this._open) {
        const list = filterAutocompleteItems(this._items, this._input.value);
        this._showList(list, list.length - 1);
      } else if (this._filtered.length > 0) {
        this._active = this._active <= 0 ? this._filtered.length - 1 : this._active - 1;
        this._updateActive();
      }
    } else if (event.key === 'Enter') {
      if (this._open && this._active >= 0 && this._filtered[this._active]) {
        event.preventDefault();
        this._select(this._filtered[this._active]);
      } else if (this._isStrict()) {
        event.preventDefault();
        this._validateStrict();
      }
    } else if (event.key === 'Escape' && this._open) {
      event.preventDefault();
      this._closePanel();
    } else if (event.key === 'Tab') {
      this._closePanel();
      if (this._isStrict()) this._validateStrict();
    }
  }

  _showList(list, active) {
    this._filtered = list;
    this._active = active;
    this._renderList();
    this._updateActive();
    this._openPanel();
  }

  _renderList() {
    if (!this._panel || !this._input) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    this._panel.replaceChildren();
    this._optionEls = [];
    this._input.removeAttribute('aria-activedescendant');

    if (this._filtered.length === 0) {
      if (this._items.length > 0) {
        const empty = document.createElement('div');
        empty.className = 'wts-autocomplete-empty';
        empty.textContent = strings['autocomplete.empty'];
        this._panel.append(empty);
      }
      return;
    }

    this._filtered.forEach((item, index) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'wts-autocomplete-option';
      option.id = `${this._uid}-opt-${index}`;
      option.dataset.index = String(index);
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', index === this._active ? 'true' : 'false');
      option.tabIndex = -1;

      const label = document.createElement('span');
      label.textContent = item.label;
      option.append(label);

      if (item.hint) {
        const hint = document.createElement('span');
        hint.className = 'wts-autocomplete-option-hint';
        hint.textContent = item.hint;
        option.append(hint);
      }
      this._panel.append(option);
      this._optionEls.push(option);
    });
  }

  _updateActive() {
    this._optionEls.forEach((option, index) => {
      const active = index === this._active;
      option.classList.toggle('is-active', active);
      option.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const activeOption = this._optionEls[this._active];
    if (activeOption) {
      this._input.setAttribute('aria-activedescendant', activeOption.id);
      if (typeof activeOption.scrollIntoView === 'function') {
        activeOption.scrollIntoView({ block: 'nearest' });
      }
    } else {
      this._input.removeAttribute('aria-activedescendant');
    }
  }

  _openPanel() {
    if (!this._panel) return;
    if (this._items.length === 0) {
      this._closePanel();
      return;
    }
    const wasOpen = this._open;
    this._panel.hidden = false;
    this._open = true;
    this.classList.add('is-open');
    this._input.setAttribute('aria-expanded', 'true');
    if (!wasOpen) {
      this.dispatchEvent(new CustomEvent('wts-autocomplete-open', { bubbles: true }));
    }
  }

  _closePanel() {
    if (!this._panel) return;
    const wasOpen = this._open;
    this._open = false;
    this._panel.hidden = true;
    this.classList.remove('is-open');
    this._input.setAttribute('aria-expanded', 'false');
    this._input.removeAttribute('aria-activedescendant');
    this._active = -1;
    if (wasOpen) {
      this.dispatchEvent(new CustomEvent('wts-autocomplete-close', { bubbles: true }));
    }
  }

  _onPanelPointerDown(event) {
    const option = event.target instanceof Element
      ? event.target.closest('.wts-autocomplete-option')
      : null;
    if (!option) return;
    event.preventDefault();
    const index = Number(option.dataset.index);
    if (!Number.isInteger(index)) return;
    this._pointerPicked = true;
    this._select(this._filtered[index]);
    setTimeout(() => {
      this._pointerPicked = false;
    }, 0);
  }

  _onPanelClick(event) {
    if (this._pointerPicked) {
      this._pointerPicked = false;
      return;
    }
    if (!this._open) return;
    const option = event.target instanceof Element
      ? event.target.closest('.wts-autocomplete-option')
      : null;
    if (!option) return;
    const index = Number(option.dataset.index);
    if (Number.isInteger(index)) this._select(this._filtered[index]);
  }

  _select(item) {
    if (!item) return;
    if (this._blurTimer) {
      clearTimeout(this._blurTimer);
      this._blurTimer = null;
    }
    this._selected = item;
    this._input.value = item.label;
    this._clearInvalid();
    this._closePanel();
    this.classList.remove('is-picked');
    void this.offsetWidth;
    this.classList.add('is-picked');
    if (this._pickedTimer) clearTimeout(this._pickedTimer);
    this._pickedTimer = setTimeout(() => {
      this._pickedTimer = null;
      this.classList.remove('is-picked');
    }, 360);
    this._input.dispatchEvent(new Event('change', { bubbles: true }));
    this.dispatchEvent(
      new CustomEvent('wts-select', {
        bubbles: true,
        detail: { value: item.value, label: item.label, item },
      })
    );
  }

  _validateStrict() {
    const text = this._input.value.trim();
    if (!text) {
      this._selected = null;
      this._clearInvalid();
      return;
    }
    const normalized = normalizeAutocompleteText(text);
    const match = this._items.find(
      (item) =>
        normalizeAutocompleteText(item.label) === normalized ||
        normalizeAutocompleteText(item.value) === normalized
    );
    if (match) {
      this._selected = match;
      this._input.value = match.label;
      this._clearInvalid();
      return;
    }
    this._selected = null;
    this._input.value = '';
    this._field.classList.add('is-invalid');
    this._input.setAttribute('aria-invalid', 'true');
    this.dispatchEvent(new CustomEvent('wts-invalid', { bubbles: true, detail: { text } }));
  }
}

export function registerWtsAutocomplete() {
  if (globalThis.customElements && !customElements.get('wts-autocomplete')) {
    customElements.define('wts-autocomplete', WtsAutocomplete);
  }
}

registerWtsAutocomplete();
