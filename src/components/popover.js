/*
 * wts-ui interactive popover: declarative trigger + panel, viewport-aware
 * fixed positioning, outside click / Escape close and aria-expanded wiring.
 * Markup:
 *   <button data-wts-popover-toggle="my-popover" aria-haspopup="dialog">Open</button>
 *   <div class="wts-popover" id="my-popover" hidden>...</div>
 */
import { computeTooltipPosition } from './tooltip.js';

let currentPanel = null;
let currentState = null;

function reposition() {
  if (!currentPanel || !currentState?.trigger) return;
  const trigger = currentState.trigger;
  if (!trigger.isConnected) {
    closePopover();
    return;
  }
  const placement = currentPanel.getAttribute('data-popover-pos') || trigger.getAttribute('data-popover-pos') || 'bottom';
  const rect = currentPanel.getBoundingClientRect();
  const position = computeTooltipPosition(
    trigger.getBoundingClientRect(),
    { width: rect.width, height: rect.height },
    placement,
    { width: window.innerWidth, height: window.innerHeight },
    10,
    8
  );
  currentPanel.style.left = `${Math.round(position.x)}px`;
  currentPanel.style.top = `${Math.round(position.y)}px`;
  currentPanel.dataset.placement = position.placement;
}

function onKeydown(event) {
  if (event.key !== 'Escape' || !currentPanel) return;
  event.preventDefault();
  const trigger = currentState?.trigger;
  closePopover();
  if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
}

function onPointerDown(event) {
  if (!currentPanel) return;
  const target = event.target;
  if (target instanceof Node && (currentPanel.contains(target) || currentState?.trigger?.contains(target))) return;
  closePopover();
}

export function closePopover() {
  if (!currentPanel) return;
  const panel = currentPanel;
  const trigger = currentState?.trigger;
  panel.hidden = true;
  panel.classList.remove('is-open');
  panel._wtsPopoverState = null;
  trigger?.setAttribute('aria-expanded', 'false');
  currentPanel = null;
  currentState = null;
  document.removeEventListener('pointerdown', onPointerDown, true);
  document.removeEventListener('keydown', onKeydown);
  window.removeEventListener('resize', reposition);
  window.removeEventListener('scroll', reposition, true);
}

export function openPopover(panel, trigger) {
  if (!(panel instanceof HTMLElement) || !(trigger instanceof HTMLElement)) return;
  if (currentPanel) closePopover();
  currentPanel = panel;
  currentState = { trigger };
  panel.hidden = false;
  panel.classList.add('is-open');
  if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
  if (!panel.hasAttribute('tabindex')) panel.tabIndex = -1;
  panel._wtsPopoverState = currentState;
  if (!panel.id) panel.id = `wts-popover-${Math.random().toString(36).slice(2, 8)}`;
  trigger.setAttribute('aria-expanded', 'true');
  trigger.setAttribute('aria-controls', panel.id);
  trigger.setAttribute('aria-haspopup', 'dialog');
  reposition();
  requestAnimationFrame(() => {
    reposition();
    panel.focus?.({ preventScroll: true });
  });
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition, true);
  panel.dispatchEvent(new CustomEvent('wts-popover-open', { bubbles: true, detail: { trigger } }));
}

export function togglePopover(panel, trigger) {
  if (currentPanel === panel) closePopover();
  else openPopover(panel, trigger);
}

export function enhancePopovers(root = document) {
  root.querySelectorAll?.('[data-wts-popover-toggle]').forEach((trigger) => {
    const id = trigger.getAttribute('data-wts-popover-toggle');
    const panel = id ? document.getElementById(id) : null;
    if (!panel) return;
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', panel.id);
    if (!trigger.hasAttribute('aria-expanded')) trigger.setAttribute('aria-expanded', 'false');
    panel.hidden = true;
  });
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest('[data-wts-popover-toggle]');
    if (!trigger) return;
    const id = trigger.getAttribute('data-wts-popover-toggle');
    const panel = id ? document.getElementById(id) : null;
    if (!panel) return;
    event.preventDefault();
    togglePopover(panel, trigger);
  });

  const init = () => enhancePopovers();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const closer = target.closest('[data-wts-popover-close]');
    if (!closer) return;
    const panel = closer.closest('.wts-popover');
    if (panel && panel === currentPanel) closePopover();
  });
}
