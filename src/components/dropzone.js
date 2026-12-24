/*
 * wts-ui <wts-dropzone> — accessible file picker + drag/drop area.
 * Attributes: name, accept, multiple, label, hint, input-label, locale
 * Events: wts-files with { files: File[] }, plus native input/change bubbling.
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
let dropzoneCounter = 0;

export function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value < 0) return '';
  if (value < 1024) return `${value} B`;
  const units = ['KB', 'MB', 'GB'];
  let size = value / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unit]}`;
}

function uploadIcon() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M12 16V4m0 0L7 9m5-5l5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3');
  svg.append(path);
  return svg;
}

export class WtsDropzone extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'label', 'hint', 'input-label'];
  }

  constructor() {
    super();
    this._built = false;
    this._files = [];
    this._id = `wts-dropzone-${++dropzoneCounter}`;
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;

    const name = this.getAttribute('name') ?? 'files';
    const accept = this.getAttribute('accept') ?? '';
    const multiple = this.hasAttribute('multiple');

    const zone = document.createElement('label');
    zone.className = 'wts-dropzone';
    zone.setAttribute('for', this._id);

    const input = document.createElement('input');
    input.type = 'file';
    input.id = this._id;
    input.name = name;
    input.className = 'wts-dropzone-input';
    if (accept) input.accept = accept;
    input.multiple = multiple;

    const icon = document.createElement('span');
    icon.className = 'wts-dropzone-icon';
    icon.append(uploadIcon());

    const labelEl = document.createElement('span');
    labelEl.className = 'wts-dropzone-label';

    const hintEl = document.createElement('span');
    hintEl.className = 'wts-dropzone-hint';

    zone.append(input, icon, labelEl, hintEl);

    const list = document.createElement('ul');
    list.className = 'wts-dropzone-list';

    this.append(zone, list);
    this._zone = zone;
    this._input = input;
    this._labelEl = labelEl;
    this._hintEl = hintEl;
    this._list = list;
    this._applyLocale();
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLocale());

    input.addEventListener('change', () => {
      this._files = [...input.files];
      this._renderFiles();
      this._emitFiles();
    });

    const stop = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    zone.addEventListener('dragenter', (event) => {
      stop(event);
      zone.classList.add('is-dragging');
    });
    zone.addEventListener('dragover', (event) => {
      stop(event);
      zone.classList.add('is-dragging');
    });
    zone.addEventListener('dragleave', (event) => {
      stop(event);
      if (!zone.contains(event.relatedTarget)) zone.classList.remove('is-dragging');
    });
    zone.addEventListener('drop', (event) => {
      stop(event);
      zone.classList.remove('is-dragging');
      const dropped = event.dataTransfer?.files ? [...event.dataTransfer.files] : [];
      const files = multiple ? dropped : dropped.slice(0, 1);
      this._files = files;
      try {
        const transfer = new DataTransfer();
        for (const file of files) transfer.items.add(file);
        input.files = transfer.files;
      } catch {
        // Some older browsers disallow assigning FileList; custom event still works.
      }
      this._renderFiles();
      this._emitFiles();
    });
  }

  get files() {
    return [...this._files];
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
  }

  attributeChangedCallback() {
    if (this._built) this._applyLocale();
  }

  _applyLocale() {
    if (!this._input || !this._labelEl || !this._hintEl) return;
    const strings = getStrings(this.getAttribute('locale') ?? undefined);
    this._labelEl.textContent = this.getAttribute('label') || strings['dropzone.label'];
    this._hintEl.textContent = this.getAttribute('hint') || strings['dropzone.hint'];
    this._input.setAttribute('aria-label', this.getAttribute('input-label') || strings['dropzone.input']);
  }

  _renderFiles() {
    const items = this._files.map((file) => {
      const li = document.createElement('li');
      li.className = 'wts-dropzone-file';
      const name = document.createElement('span');
      name.className = 'wts-dropzone-file-name';
      name.textContent = file.name;
      const size = document.createElement('span');
      size.className = 'wts-badge';
      size.textContent = formatBytes(file.size);
      li.append(name, size);
      return li;
    });
    this._list.replaceChildren(...items);
  }

  _emitFiles() {
    this.dispatchEvent(
      new CustomEvent('wts-files', {
        bubbles: true,
        detail: { files: [...this._files] },
      })
    );
  }
}

export function registerWtsDropzone() {
  if (globalThis.customElements && !customElements.get('wts-dropzone')) {
    customElements.define('wts-dropzone', WtsDropzone);
  }
}

registerWtsDropzone();
