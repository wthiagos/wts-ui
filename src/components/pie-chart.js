/*
 * wts-ui <wts-pie-chart> — accessible SVG pie chart with legend.
 * Properties: segments = [{ label, value, color? }, ...]
 * Attributes: label, locale
 * Events: none required; helper functions are exported for tests.
 */
import { getStrings, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULT_COLORS = [
  'var(--wts-accent)',
  'var(--wts-teal)',
  'var(--wts-pink)',
  'var(--wts-green)',
  'var(--wts-amber)',
  'var(--wts-yellow)',
  'var(--wts-muted)',
];
let pieCounter = 0;

export function normalizePieSegments(segments) {
  if (!Array.isArray(segments)) return [];
  const out = [];
  for (const raw of segments) {
    if (!raw || typeof raw !== 'object') continue;
    const value = Number(raw.value);
    if (!Number.isFinite(value) || value <= 0) continue;
    out.push({
      ...raw,
      label: String(raw.label ?? raw.name ?? raw.value ?? ''),
      value,
      color: raw.color ? String(raw.color) : undefined,
    });
  }
  return out;
}

export function pieSlicePath(startRatio, endRatio, cx = 80, cy = 80, r = 72) {
  const start = Math.max(0, Math.min(1, Number(startRatio) || 0));
  const end = Math.max(0, Math.min(1, Number(endRatio) || 0));
  if (end <= start) return '';
  if (end - start >= 0.9999) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  }
  const startAngle = start * Math.PI * 2 - Math.PI / 2;
  const endAngle = end * Math.PI * 2 - Math.PI / 2;
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = end - start > 0.5 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

export class WtsPieChart extends HTMLElementBase {
  static get observedAttributes() {
    return ['label', 'locale'];
  }

  constructor() {
    super();
    this._built = false;
    this._segments = [];
    this._uid = `wts-pie-${++pieCounter}`;
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;
    this.classList.add('wts-pie-chart');
    this._render();
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLabel());
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
  }

  attributeChangedCallback() {
    if (!this._built) return;
    this._applyLabel();
  }

  get segments() {
    return this._segments.slice();
  }

  set segments(next) {
    this._segments = normalizePieSegments(next);
    if (this._built) this._render();
  }

  _applyLabel() {
    if (!this._built) return;
    const label = this.getAttribute('label') || getStrings(this.getAttribute('locale') ?? undefined)['pie.label'];
    const svg = this.querySelector('.wts-pie-chart-svg');
    if (svg) svg.setAttribute('aria-label', label);
  }

  _render() {
    const segments = this._segments;
    const total = segments.reduce((sum, item) => sum + item.value, 0);
    const fragment = document.createDocumentFragment();
    const figure = document.createElement('div');
    figure.className = 'wts-pie-chart-wrap';

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 160 160');
    svg.setAttribute('class', 'wts-pie-chart-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', this.getAttribute('label') || getStrings(this.getAttribute('locale') ?? undefined)['pie.label']);
    svg.setAttribute('aria-describedby', `${this._uid}-legend`);

    if (total > 0) {
      let cursor = 0;
      segments.forEach((segment, index) => {
        const ratio = segment.value / total;
        const next = Math.min(1, cursor + ratio);
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', pieSlicePath(cursor, next));
        path.setAttribute('class', 'wts-pie-slice');
        path.dataset.index = String(index);
        path.style.setProperty('--wts-pie-color', segment.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]);
        path.style.setProperty('--wts-pie-index', String(index));
        const title = document.createElementNS(SVG_NS, 'title');
        title.textContent = `${segment.label}: ${Math.round(ratio * 100)}%`;
        path.append(title);
        svg.append(path);
        cursor = next;
      });
    } else {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', '80');
      circle.setAttribute('cy', '80');
      circle.setAttribute('r', '66');
      circle.setAttribute('class', 'wts-pie-empty-ring');
      svg.append(circle);
    }

    const legend = document.createElement('ul');
    legend.className = 'wts-pie-legend';
    legend.id = `${this._uid}-legend`;
    if (total > 0) {
      segments.forEach((segment, index) => {
        const li = document.createElement('li');
        li.className = 'wts-pie-legend-item';
        const swatch = document.createElement('span');
        swatch.className = 'wts-pie-swatch';
        swatch.setAttribute('aria-hidden', 'true');
        swatch.style.setProperty('--wts-pie-color', segment.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]);
        const label = document.createElement('span');
        label.className = 'wts-pie-legend-label';
        label.textContent = segment.label;
        const value = document.createElement('strong');
        value.className = 'wts-pie-legend-value';
        value.textContent = `${Math.round((segment.value / total) * 100)}%`;
        li.append(swatch, label, value);
        legend.append(li);
      });
    } else {
      const li = document.createElement('li');
      li.className = 'wts-pie-legend-item is-empty';
      li.textContent = '\u2014';
      legend.append(li);
    }

    const canvas = document.createElement('div');
    canvas.className = 'wts-pie-chart-canvas';
    canvas.append(svg);
    figure.append(canvas, legend);
    fragment.append(figure);
    this.replaceChildren(fragment);
  }
}

export function registerWtsPieChart() {
  if (globalThis.customElements && !customElements.get('wts-pie-chart')) {
    customElements.define('wts-pie-chart', WtsPieChart);
  }
}

registerWtsPieChart();
