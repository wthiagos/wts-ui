/*
 * wts-ui button ripple — "drop of water" effect inside .wts-btn and FAB buttons.
 * Uses the Web Animations API + clip-path (no inline styles, CSP friendly).
 */
export function getRippleGeometry(rect, clientX, clientY, centered = false) {
  const x = centered ? rect.width / 2 : clientX - rect.left;
  const y = centered ? rect.height / 2 : clientY - rect.top;
  const clampedX = Math.min(Math.max(x, 0), rect.width);
  const clampedY = Math.min(Math.max(y, 0), rect.height);
  const radius = Math.hypot(
    Math.max(clampedX, rect.width - clampedX),
    Math.max(clampedY, rect.height - clampedY)
  );
  return { x: clampedX, y: clampedY, radius };
}

function reducedMotion() {
  return (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function createRipple(button, event) {
  if (!button || !(button instanceof Element)) return null;
  if (button.matches?.(':disabled, [aria-disabled="true"]')) return null;
  if (reducedMotion() || typeof button.animate !== 'function') return null;

  const rect = button.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  const buttonTag = button.tagName;
  if (buttonTag === 'BUTTON' && typeof button.disabled === 'boolean' && button.disabled) return null;

  const centered = !event || event.detail === 0;
  const { x, y, radius } = getRippleGeometry(
    rect,
    event?.clientX ?? 0,
    event?.clientY ?? 0,
    centered
  );

  const ripple = document.createElement('span');
  ripple.className = 'wts-ripple';
  ripple.setAttribute('aria-hidden', 'true');
  button.append(ripple);

  const animation = ripple.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0.34 },
      { clipPath: `circle(${Math.ceil(radius)}px at ${x}px ${y}px)`, opacity: 0 },
    ],
    { duration: 560, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
  );

  let removed = false;
  const cleanup = () => {
    if (removed) return;
    removed = true;
    ripple.remove();
  };
  animation.addEventListener('finish', cleanup, { once: true });
  animation.addEventListener('cancel', cleanup, { once: true });
  setTimeout(cleanup, 700);
  return ripple;
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('.wts-btn, .wts-btn-geo, .wts-ring-btn, .wts-fab-trigger, .wts-fab-action');
    if (!button) return;
    createRipple(button, event);
  });
}
