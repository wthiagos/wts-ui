/*
 * wts-ui fixed side navigation with icon + label and icon-only collapsed mode.
 * Markup: <nav class="wts-sidenav" id="main-nav"> ...
 *   <button data-wts-sidenav-toggle="main-nav">...</button>
 *   <a class="wts-sidenav-item" href="#" title="..."><span class="wts-icon">...</span><span class="wts-sidenav-label">...</span></a>
 */
export function toggleSidenav(nav, force) {
  if (!(nav instanceof Element)) return false;
  const collapsed = force === undefined ? !nav.classList.contains('is-collapsed') : Boolean(force);
  nav.classList.toggle('is-collapsed', collapsed);
  nav.querySelectorAll('[data-wts-sidenav-toggle]').forEach((button) => {
    button.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    const label = collapsed
      ? button.getAttribute('data-collapsed-label')
      : button.getAttribute('data-expanded-label');
    if (label) button.setAttribute('aria-label', label);
  });
  nav.dispatchEvent(
    new CustomEvent('wts-sidenav-toggle', { bubbles: true, detail: { collapsed } })
  );
  return collapsed;
}

export function enhanceSidenavs(root = document) {
  root.querySelectorAll?.('.wts-sidenav').forEach((nav) => {
    const collapsed = nav.classList.contains('is-collapsed');
    nav.querySelectorAll('[data-wts-sidenav-toggle]').forEach((button) => {
      button.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      button.setAttribute('aria-controls', nav.id || '');
      const label = collapsed
        ? button.getAttribute('data-collapsed-label')
        : button.getAttribute('data-expanded-label');
      if (label) button.setAttribute('aria-label', label);
    });
  });
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const toggle = target.closest('[data-wts-sidenav-toggle]');
    if (!toggle) return;
    const id = toggle.getAttribute('data-wts-sidenav-toggle');
    const nav = id ? document.getElementById(id) : toggle.closest('.wts-sidenav');
    if (nav) {
      event.preventDefault();
      toggleSidenav(nav);
    }
  });

  const init = () => enhanceSidenavs();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
