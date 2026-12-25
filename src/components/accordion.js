/*
 * wts-ui accordion animation enhancement for native <details> items.
 * Markup: <details class="wts-accordion-item" name="group">
 *           <summary class="wts-accordion-trigger">Question</summary>
 *           <div class="wts-accordion-panel">Answer</div>
 *         </details>
 * Keeps native semantics, adds height/opacity animation and replicates the
 * exclusive `name` accordion group with JS so closing items can animate.
 */
const ANIMATION_DURATION = 300;
const ANIMATION_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';

function prefersReducedMotion() {
  return typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function findSummary(details) {
  return [...details.children].find((child) => child.tagName === 'SUMMARY') ?? null;
}

function closeGroupSiblings(details, group) {
  if (!group) return;
  document.querySelectorAll('.wts-accordion-item').forEach((item) => {
    if (item !== details && item._wtsAccordionApi && item.dataset.wtsAccordionGroup === group) {
      item._wtsAccordionApi.close({ animate: true });
    }
  });
}

export function enhanceAccordion(details) {
  if (!details || details._wtsAccordionApi || details.tagName !== 'DETAILS') return details;
  if (typeof document === 'undefined') return details;

  const summary = findSummary(details);
  if (!summary) return details;

  const content = document.createElement('div');
  content.className = 'wts-accordion-content';
  content.append(...[...details.childNodes].filter((node) => node !== summary));
  details.append(content);

  const group = details.getAttribute('name') || '';
  if (group) {
    details.removeAttribute('name');
    details.dataset.wtsAccordionGroup = group;
  }

  let open = details.hasAttribute('open');
  let animation = null;
  let token = 0;

  const cancelAnimation = () => {
    token += 1;
    if (animation) {
      animation.cancel();
      animation = null;
    }
  };

  const setOpen = (next, options = {}) => {
    const nextOpen = Boolean(next);
    const animate = options.animate !== false;
    if (nextOpen === open && !options.force) return;
    const from = content.getBoundingClientRect().height;
    const wasDetailsOpen = details.open;
    cancelAnimation();
    if (nextOpen) closeGroupSiblings(details, group);
    const current = token;
    open = nextOpen;
    details.classList.toggle('is-closing', !nextOpen);
    if (nextOpen) details.open = true;
    const motion = animate && !prefersReducedMotion();
    if (!motion) {
      if (!nextOpen) {
        details.open = false;
        details.classList.remove('is-closing');
      }
      return;
    }
    const target = nextOpen ? content.scrollHeight : 0;
    const start = nextOpen ? (wasDetailsOpen && from > 0 ? from : 0) : from;
    if (nextOpen && target <= 0) return;
    if (!nextOpen && start <= 0) {
      details.open = false;
      details.classList.remove('is-closing');
      return;
    }
    animation = content.animate(
      [
        { height: `${start}px`, opacity: nextOpen && start === 0 ? 0 : 1 },
        { height: `${target}px`, opacity: nextOpen ? 1 : 0 },
      ],
      { duration: ANIMATION_DURATION, easing: ANIMATION_EASING }
    );
    const active = animation;
    active.finished
      .then(() => {
        if (token !== current) return;
        animation = null;
        if (!open) {
          details.open = false;
          details.classList.remove('is-closing');
        }
      })
      .catch(() => {});
  };

  const api = {
    get open() {
      return open;
    },
    open(options = {}) {
      setOpen(true, options);
    },
    close(options = {}) {
      setOpen(false, options);
    },
    toggle(force, options = {}) {
      const next = force === undefined ? !open : Boolean(force);
      setOpen(next, options);
    },
  };
  details._wtsAccordionApi = api;

  summary.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    api.toggle();
  });

  const observer = new MutationObserver(() => {
    const attrOpen = details.hasAttribute('open');
    if (attrOpen !== open) {
      cancelAnimation();
      open = attrOpen;
      details.classList.remove('is-closing');
    }
  });
  observer.observe(details, { attributes: true, attributeFilter: ['open'] });

  return details;
}

export function enhanceAccordions(root = document) {
  root.querySelectorAll?.('details.wts-accordion-item').forEach((details) => enhanceAccordion(details));
  return root;
}

if (typeof document !== 'undefined') {
  const init = () => enhanceAccordions();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
