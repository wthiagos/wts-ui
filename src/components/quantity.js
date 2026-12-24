/*
 * wts-ui quantity selector: delegated step buttons and clamping for markup:
 * <div class="wts-quantity">
 *   <button class="wts-qty-btn" type="button" data-wts-qty="-1">−</button>
 *   <input class="wts-qty-input" type="number" value="1" min="0" max="99">
 *   <button class="wts-qty-btn" type="button" data-wts-qty="1">+</button>
 * </div>
 */
export function stepQuantity(current, step, min = -Infinity, max = Infinity) {
  const base = Number.isFinite(Number(current)) ? Number(current) : 0;
  const delta = Number.isFinite(Number(step)) ? Number(step) : 0;
  const next = base + delta;
  const lower = Number.isFinite(Number(min)) ? Number(min) : -Infinity;
  const upper = Number.isFinite(Number(max)) ? Number(max) : Infinity;
  return Math.min(Math.max(next, lower), upper);
}

function bounds(input) {
  const min = input.min !== '' && Number.isFinite(Number(input.min)) ? Number(input.min) : -Infinity;
  const max = input.max !== '' && Number.isFinite(Number(input.max)) ? Number(input.max) : Infinity;
  return { min, max };
}

function syncQuantity(quantity) {
  if (!quantity) return;
  const input = quantity.querySelector('.wts-qty-input');
  if (!(input instanceof HTMLInputElement)) return;
  const { min, max } = bounds(input);
  const value = Number(input.value);
  quantity.querySelectorAll('[data-wts-qty]').forEach((button) => {
    const step = Number(button.getAttribute('data-wts-qty')) || 0;
    if (!Number.isFinite(value)) {
      button.disabled = false;
      return;
    }
    button.disabled = step < 0 ? value <= min : value >= max;
  });
}

export function enhanceQuantities(root = document) {
  root.querySelectorAll?.('.wts-quantity').forEach(syncQuantity);
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('[data-wts-qty]');
    if (!button) return;
    const quantity = button.closest('.wts-quantity');
    if (!quantity) return;
    const input = quantity.querySelector('.wts-qty-input');
    if (!(input instanceof HTMLInputElement) || input.disabled) return;
    const step = Number(button.getAttribute('data-wts-qty')) || 0;
    const { min, max } = bounds(input);
    const current = Number(input.value);
    const next = stepQuantity(Number.isFinite(current) ? current : 0, step, min, max);
    if (String(next) !== input.value) {
      input.value = String(next);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    syncQuantity(quantity);
  });

  document.addEventListener('input', (event) => {
    if (event.target instanceof Element && event.target.matches('.wts-qty-input')) {
      syncQuantity(event.target.closest('.wts-quantity'));
    }
  });

  document.addEventListener('change', (event) => {
    if (!(event.target instanceof Element) || !event.target.matches('.wts-qty-input')) return;
    const input = event.target;
    const quantity = input.closest('.wts-quantity');
    if (!quantity) return;
    const { min, max } = bounds(input);
    const value = stepQuantity(input.value, 0, min, max);
    if (String(value) !== input.value) input.value = String(value);
    syncQuantity(quantity);
  });

  const init = () => enhanceQuantities();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
