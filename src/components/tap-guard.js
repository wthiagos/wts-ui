/*
 * Shared tap/click guard for scrollable option panels (wts-select,
 * wts-autocomplete). Touch scrolling or dragging inside the panel must not
 * select an option: a click is forwarded only when the pointer went down on
 * an option and was released without moving more than `threshold` px,
 * without `pointercancel` and without an intervening `scroll` event.
 *
 * Node-import-safe: works with any EventTarget-like panel.
 */

export const TAP_GUARD_THRESHOLD = 8;

function findOption(target, selector, panel) {
  if (!target || typeof target.closest !== 'function') return null;
  const option = target.closest(selector);
  if (!option) return null;
  if (panel && typeof panel.contains === 'function' && !panel.contains(option)) return null;
  return option;
}

export function attachPanelTapGuard(
  panel,
  { optionSelector, onTap, threshold = TAP_GUARD_THRESHOLD } = {}
) {
  if (!panel || !optionSelector || typeof onTap !== 'function') {
    throw new TypeError('attachPanelTapGuard requires a panel, optionSelector and onTap');
  }

  let press = null;
  let suppressClick = false;

  function reset() {
    press = null;
    suppressClick = false;
  }

  function onPointerDown(event) {
    const option = findOption(event.target, optionSelector, panel);
    if (!option) {
      press = null;
      return;
    }
    suppressClick = false;
    press = { x: event.clientX, y: event.clientY };
  }

  function onPointerMove(event) {
    if (!press) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (Math.hypot(dx, dy) > threshold) {
      press = null;
      suppressClick = true;
    }
  }

  function onPointerUp() {
    press = null;
  }

  function onPointerCancel() {
    if (!press) return;
    press = null;
    suppressClick = true;
  }

  function onScroll() {
    if (!press) return;
    press = null;
    suppressClick = true;
  }

  function onClick(event) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    press = null;
    const option = findOption(event.target, optionSelector, panel);
    if (!option) return;
    onTap(option, event);
  }

  panel.addEventListener('pointerdown', onPointerDown);
  panel.addEventListener('pointermove', onPointerMove);
  panel.addEventListener('pointerup', onPointerUp);
  panel.addEventListener('pointercancel', onPointerCancel);
  panel.addEventListener('scroll', onScroll, true);
  panel.addEventListener('click', onClick);

  function detach() {
    panel.removeEventListener('pointerdown', onPointerDown);
    panel.removeEventListener('pointermove', onPointerMove);
    panel.removeEventListener('pointerup', onPointerUp);
    panel.removeEventListener('pointercancel', onPointerCancel);
    panel.removeEventListener('scroll', onScroll, true);
    panel.removeEventListener('click', onClick);
    reset();
  }
  detach.reset = reset;
  return detach;
}
