/*
 * wts-ui tabs enhancement: binds aria-selected state, panels, arrow/Home/End
 * navigation and disabled tabs for markup with .wts-tabs and .wts-tab.
 */
let tabsUid = 0;

export function enhanceTabs(root = document) {
  root.querySelectorAll?.('.wts-tabs').forEach((tablist) => {
    if (tablist._wtsTabsBound) return;
    tablist._wtsTabsBound = true;
    if (!tablist.hasAttribute('role')) tablist.setAttribute('role', 'tablist');
    const tabs = [...tablist.querySelectorAll('.wts-tab')];
    const idBase = tablist.id || `wts-tabs-${++tabsUid}`;

    const activate = (tab, focus = true, silent = false) => {
      if (!tab || tab.disabled) return;
      for (const item of tabs) {
        const selected = item === tab;
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
        item.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(item.getAttribute('aria-controls') ?? '');
        if (panel) panel.hidden = !selected;
      }
      if (focus) tab.focus();
      if (!silent) {
        tablist.dispatchEvent(
          new CustomEvent('wts-tab-change', {
            bubbles: true,
            detail: {
              tab: tab.id,
              panel: tab.getAttribute('aria-controls'),
            },
          })
        );
      }
    };

    tabs.forEach((tab, index) => {
      if (!tab.id) tab.id = `${idBase}-tab-${index}`;
      if (!tab.hasAttribute('aria-selected')) {
        tab.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
      }
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
      if (panel) {
        if (!panel.hasAttribute('role')) panel.setAttribute('role', 'tabpanel');
        if (!panel.hasAttribute('aria-labelledby')) panel.setAttribute('aria-labelledby', tab.id);
        if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0;
      }
      tab.addEventListener('click', () => activate(tab, false));
    });

    tablist.addEventListener('keydown', (event) => {
      const enabled = tabs.filter((tab) => !tab.disabled);
      const current = enabled.indexOf(document.activeElement);
      if (current < 0) return;
      let next = null;
      if (event.key === 'ArrowRight') next = (current + 1) % enabled.length;
      else if (event.key === 'ArrowLeft') next = (current - 1 + enabled.length) % enabled.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = enabled.length - 1;
      if (next === null) return;
      event.preventDefault();
      activate(enabled[next], true);
    });

    const initial =
      tabs.find((tab) => tab.getAttribute('aria-selected') === 'true' && !tab.disabled) ??
      tabs.find((tab) => !tab.disabled);
    if (initial) activate(initial, false, true);
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => enhanceTabs(), { once: true });
  } else {
    enhanceTabs();
  }
}
