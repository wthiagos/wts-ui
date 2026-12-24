/*
 * wts-ui tooltip enhancement: replaces the CSS-only pseudo tooltip with a
 * viewport-aware fixed tooltip that flips/clamps at screen edges. Supports
 * top, bottom, left and right via data-tip-pos (or .wts-tip-below).
 */
const TIP_ID = 'wts-tooltip';
let tip = null;
let active = null;
let previousDescribedBy = null;

function reduceMotion() {
  return (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function ensureTip() {
  if (tip?.isConnected) return tip;
  tip = document.createElement('div');
  tip.id = TIP_ID;
  tip.className = 'wts-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.setAttribute('aria-hidden', 'true');
  document.body.append(tip);
  return tip;
}

export function computeTooltipPosition(rect, tipSize, placement = 'top', viewport = { width: 0, height: 0 }, gap = 8, edge = 8) {
  let side = ['top', 'bottom', 'left', 'right'].includes(placement) ? placement : 'top';
  const centerX = rect.left + rect.width / 2 - tipSize.width / 2;
  const centerY = rect.top + rect.height / 2 - tipSize.height / 2;
  let x = centerX;
  let y = rect.top - tipSize.height - gap;

  if (side === 'bottom') {
    x = centerX;
    y = rect.bottom + gap;
    if (y + tipSize.height > viewport.height - edge) {
      side = 'top';
      y = rect.top - tipSize.height - gap;
    }
  } else if (side === 'left') {
    x = rect.left - tipSize.width - gap;
    y = centerY;
    if (x < edge) {
      side = 'right';
      x = rect.right + gap;
    }
  } else if (side === 'right') {
    x = rect.right + gap;
    y = centerY;
    if (x + tipSize.width > viewport.width - edge) {
      side = 'left';
      x = rect.left - tipSize.width - gap;
    }
  } else {
    if (y < edge) {
      side = 'bottom';
      y = rect.bottom + gap;
    }
  }

  const maxX = Math.max(edge, viewport.width - tipSize.width - edge);
  const maxY = Math.max(edge, viewport.height - tipSize.height - edge);
  x = Math.min(Math.max(x, edge), maxX);
  y = Math.min(Math.max(y, edge), maxY);
  return { x, y, placement: side };
}

function show(target) {
  if (!target || !target.isConnected) return;
  const text = target.getAttribute('data-tip') ?? '';
  if (!text) return;
  if (active && active !== target) hide();

  const element = ensureTip();
  active = target;
  element.textContent = text;
  const placement = target.getAttribute('data-tip-pos') ||
    (target.classList.contains('wts-tip-below') ? 'bottom' : 'top');

  previousDescribedBy = target.getAttribute('aria-describedby');
  target.setAttribute('aria-describedby', TIP_ID);

  const size = element.getBoundingClientRect();
  const position = computeTooltipPosition(
    target.getBoundingClientRect(),
    { width: size.width, height: size.height },
    placement,
    { width: window.innerWidth, height: window.innerHeight }
  );
  element.style.left = `${Math.round(position.x)}px`;
  element.style.top = `${Math.round(position.y)}px`;
  element.dataset.placement = position.placement;
  element.setAttribute('aria-hidden', 'false');
  element.classList.toggle('is-visible', !reduceMotion());
  if (reduceMotion()) element.classList.add('is-visible');
}

function hide() {
  if (!active) return;
  if (active.getAttribute('aria-describedby') === TIP_ID) {
    if (previousDescribedBy) active.setAttribute('aria-describedby', previousDescribedBy);
    else active.removeAttribute('aria-describedby');
  }
  previousDescribedBy = null;
  active = null;
  if (tip) {
    tip.classList.remove('is-visible');
    tip.setAttribute('aria-hidden', 'true');
  }
}

function bind(target) {
  if (!(target instanceof HTMLElement) || target._wtsTipBound) return;
  if (!target.classList.contains('wts-tip') && !target.hasAttribute('data-tip')) return;
  target._wtsTipBound = true;
  target.classList.add('wts-tip-ready');
  target.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    show(target);
  });
  target.addEventListener('pointerleave', hide);
  target.addEventListener('focusin', () => show(target));
  target.addEventListener('focusout', hide);
  target.addEventListener('pointerdown', hide);
}

export function enhanceTooltips(root = document) {
  root.querySelectorAll?.('.wts-tip[data-tip]').forEach(bind);
}

if (typeof document !== 'undefined') {
  const init = () => enhanceTooltips();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('resize', hide);
}
