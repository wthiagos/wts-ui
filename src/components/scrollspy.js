/*
 * wts-ui scrollspy: highlights navigation links whose target sections are
 * currently active while scrolling. Markup:
 *   <nav class="wts-scrollspy"><a href="#section-a">A</a> ...</nav>
 */
export function enhanceScrollspy(root = document) {
  const spies = [];
  if (root instanceof Element && root.matches?.('.wts-scrollspy, [data-wts-scrollspy]')) spies.push(root);
  root.querySelectorAll?.('.wts-scrollspy, [data-wts-scrollspy]').forEach((spy) => spies.push(spy));
  spies.forEach((spy) => {
    if (!(spy instanceof HTMLElement) || spy._wtsScrollspy) return;
    spy._wtsScrollspy = true;
    const links = [...spy.querySelectorAll('a[href^="#"]')];
    const items = links
      .map((link) => {
        const id = link.getAttribute('href')?.slice(1) ?? '';
        const target = id ? document.getElementById(id) : null;
        return target instanceof HTMLElement ? { link, target } : null;
      })
      .filter(Boolean);
    if (items.length === 0) return;

    let activeId = '';
    const setActive = (id) => {
      if (id === activeId) return;
      activeId = id;
      for (const { link } of items) {
        if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
      spy.dispatchEvent(
        new CustomEvent('wts-scrollspy-change', { bubbles: true, detail: { id } })
      );
    };
    const update = () => {
      const offset = 120;
      let current = items[0].target.id;
      for (const { target } of items) {
        if (target.getBoundingClientRect().top - offset <= 0) current = target.id;
      }
      setActive(current);
    };
    let scheduled = false;
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        update();
      });
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
  });
}

if (typeof document !== 'undefined') {
  const init = () => enhanceScrollspy();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
