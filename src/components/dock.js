/*
 * wts-ui dock notch enhancement: measures the active dock item and positions
 * the concave mask cutout with the --wts-notch-x custom property. CSS handles
 * the shape and @property transition; without this script the dock stays a
 * normal glass pill (no notch).
 */
export function updateDockNotch(dock) {
  if (!dock) return;
  const active = dock.querySelector(
    '.wts-dock-item[aria-current="page"], .wts-dock-item.is-active'
  );
  if (!active) {
    dock.removeAttribute('data-wts-has-notch');
    dock.style.removeProperty('--wts-notch-x');
    return;
  }
  const dockRect = dock.getBoundingClientRect();
  const itemRect = active.getBoundingClientRect();
  if (dockRect.width === 0 || itemRect.width === 0) return;
  const x = itemRect.left - dockRect.left + itemRect.width / 2;
  dock.style.setProperty('--wts-notch-x', `${Math.round(x * 10) / 10}px`);
  // Use a data attribute (not class) so the MutationObserver watching class
  // changes on dock descendants does not retrigger itself forever.
  dock.setAttribute('data-wts-has-notch', '');
}

export function enhanceDock(dock) {
  if (!dock || dock._wtsDockEnhanced) return;
  dock._wtsDockEnhanced = true;
  const update = () => updateDockNotch(dock);
  update();

  if (typeof MutationObserver === 'function') {
    const observer = new MutationObserver(update);
    observer.observe(dock, {
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-current', 'class'],
    });
    dock._wtsDockObserver = observer;
  }
  if (typeof ResizeObserver === 'function') {
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(dock);
    dock._wtsDockResizeObserver = resizeObserver;
  }
}

export function enhanceDocks(root = document) {
  root.querySelectorAll?.('.wts-dock').forEach(enhanceDock);
}

if (typeof document !== 'undefined') {
  const init = () => enhanceDocks();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', () => {
      document.querySelectorAll('.wts-dock').forEach(updateDockNotch);
    });
  }
}
