/*
 * wts-ui <wts-carousel> — Embla-style scroll-snap carousel without dependencies.
 * Markup: <wts-carousel label="Highlights"> ...slides as children... </wts-carousel>
 * Works with native touch scrolling; prev/next buttons, dots, and keyboard arrows.
 */
import { getStrings, translate, watchWtsLocale } from '../i18n.js';

const HTMLElementBase = globalThis.HTMLElement ?? class {};
const SVG_NS = 'http://www.w3.org/2000/svg';

function reducedMotion() {
  return (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function chevron(direction) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', direction < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6');
  svg.append(path);
  return svg;
}

export class WtsCarousel extends HTMLElementBase {
  static get observedAttributes() {
    return ['locale', 'label', 'prev-label', 'next-label', 'dot-label'];
  }

  constructor() {
    super();
    this._built = false;
    this._index = 0;
    this._slides = [];
    this._onScroll = this._onScroll.bind(this);
  }

  connectedCallback() {
    if (this._built) return;
    this._built = true;

    const slides = [...this.children];
    if (slides.length === 0) return;

    this.classList.add('wts-carousel');
    const strings = getStrings(this.getAttribute('locale') ?? undefined);

    const viewport = document.createElement('div');
    viewport.className = 'wts-carousel-viewport';
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'group');
    viewport.setAttribute('aria-roledescription', 'carousel');
    viewport.setAttribute('aria-label', this.getAttribute('label') || strings['carousel.label']);

    const track = document.createElement('div');
    track.className = 'wts-carousel-track';

    slides.forEach((slide) => {
      slide.classList.add('wts-carousel-slide');
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', 'slide');
      track.append(slide);
    });

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'wts-btn wts-btn-icon wts-btn-sm wts-carousel-btn';
    prev.dataset.wtsDir = '-1';
    prev.append(chevron(-1));

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'wts-btn wts-btn-icon wts-btn-sm wts-carousel-btn';
    next.dataset.wtsDir = '1';
    next.append(chevron(1));

    const dots = document.createElement('div');
    dots.className = 'wts-carousel-dots';
    const dotLabel = this.getAttribute('dot-label') || strings['carousel.dot'];
    if (this.getAttribute('dots') !== 'false' && slides.length > 1) {
      slides.forEach((_, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'wts-carousel-dot';
        dot.setAttribute('aria-label', `${dotLabel} ${index + 1}`);
        dot.dataset.wtsDot = String(index);
        dot.addEventListener('click', () => this.scrollToIndex(index));
        dots.append(dot);
      });
    }

    viewport.append(track);
    const stage = document.createElement('div');
    stage.className = 'wts-carousel-stage';
    stage.append(prev, viewport, next);
    this.append(stage, dots);
    this._viewport = viewport;
    this._track = track;
    this._slides = slides;
    this._prev = prev;
    this._next = next;
    this._dots = dots;
    this._applyLabels();
    this._unwatchLocale = watchWtsLocale(this, () => this._applyLabels());

    prev.addEventListener('click', () => this.scrollToIndex(this._index - 1));
    next.addEventListener('click', () => this.scrollToIndex(this._index + 1));
    viewport.addEventListener('scroll', this._onScroll, { passive: true });
    viewport.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        this.scrollToIndex(this._index - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        this.scrollToIndex(this._index + 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        this.scrollToIndex(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        this.scrollToIndex(this._slides.length - 1);
      }
    });

    if (typeof ResizeObserver === 'function') {
      this._resizeObserver = new ResizeObserver(() => this._updateControls());
      this._resizeObserver.observe(viewport);
    }
    this._updateControls();
  }

  disconnectedCallback() {
    this._unwatchLocale?.();
    this._resizeObserver?.disconnect();
  }

  attributeChangedCallback() {
    if (this._built) this._applyLabels();
  }

  _applyLabels() {
    if (!this._viewport) return;
    const locale = this.getAttribute('locale') ?? undefined;
    const strings = getStrings(locale);
    const label = this.getAttribute('label') || strings['carousel.label'];
    this._viewport.setAttribute('aria-label', label);
    this._prev?.setAttribute('aria-label', this.getAttribute('prev-label') || strings['carousel.prev']);
    this._next?.setAttribute('aria-label', this.getAttribute('next-label') || strings['carousel.next']);
    const dotLabel = this.getAttribute('dot-label') || strings['carousel.dot'];
    this._slides.forEach((slide, index) => {
      slide.setAttribute('aria-label', translate(locale, 'carousel.slide', {
        label,
        index: index + 1,
        total: this._slides.length,
      }));
    });
    if (this._dots) {
      [...this._dots.children].forEach((dot, index) => {
        dot.setAttribute('aria-label', `${dotLabel} ${index + 1}`);
      });
    }
  }

  scrollToIndex(index) {
    if (!this._viewport || this._slides.length === 0) return;
    const clamped = Math.min(this._slides.length - 1, Math.max(0, index));
    const slide = this._slides[clamped];
    const left = slide.offsetLeft;
    const reduce = reducedMotion();
    this._viewport.scrollTo({
      left,
      behavior: reduce ? 'auto' : 'smooth',
    });
    this._index = clamped;
    this._updateControls();
    this.dispatchEvent(
      new CustomEvent('wts-slide-change', {
        bubbles: true,
        detail: { index: clamped, count: this._slides.length },
      })
    );
  }

  _onScroll() {
    if (this._raf) return;
    const run = () => {
      this._raf = null;
      if (!this._viewport || this._slides.length === 0) return;
      const left = this._viewport.scrollLeft;
      let nearest = 0;
      let shortest = Infinity;
      this._slides.forEach((slide, index) => {
        const distance = Math.abs(slide.offsetLeft - left);
        if (distance < shortest) {
          shortest = distance;
          nearest = index;
        }
      });
      if (nearest !== this._index) {
        this._index = nearest;
        this.dispatchEvent(
          new CustomEvent('wts-slide-change', {
            bubbles: true,
            detail: { index: nearest, count: this._slides.length },
          })
        );
      }
      this._updateControls();
    };
    this._raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : run();
  }

  _updateControls() {
    if (!this._viewport) return;
    const { scrollLeft, clientWidth, scrollWidth } = this._viewport;
    const prevDisabled = scrollLeft <= 4;
    const nextDisabled = scrollLeft + clientWidth >= scrollWidth - 4;
    if (this._prev) this._prev.disabled = prevDisabled;
    if (this._next) this._next.disabled = nextDisabled;
    if (this._dots) {
      [...this._dots.children].forEach((dot, index) => {
        if (index === this._index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    }
  }
}

export function registerWtsCarousel() {
  if (globalThis.customElements && !customElements.get('wts-carousel')) {
    customElements.define('wts-carousel', WtsCarousel);
  }
}

registerWtsCarousel();
