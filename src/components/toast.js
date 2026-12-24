/*
 * wts-ui toast — lightweight Sonner-inspired toasts.
 * Usage: import { toast } from './components/toast.js'; toast('Saved');
 */
import { resolveLocale, translate } from '../i18n.js';

let host = null;

function getHost() {
  if (typeof document === 'undefined' || !document.body) return null;
  if (!host || !host.isConnected) {
    host = document.createElement('div');
    host.className = 'wts-toast-host';
    host.setAttribute('aria-live', 'polite');
    host.setAttribute('aria-atomic', 'false');
    document.body.append(host);
  }
  return host;
}

const TYPES = new Set(['info', 'success', 'danger']);
const MAX_STACK = 4;

export function toast(message, options = {}) {
  const hostEl = getHost();
  if (!hostEl) return null;
  while (hostEl.children.length >= MAX_STACK) {
    hostEl.firstElementChild?.remove();
  }

  const type = TYPES.has(options.type) ? options.type : 'info';
  const duration = options.duration ?? 4200;
  const dismissLabel =
    options.dismissLabel ?? translate(resolveLocale(options.locale), 'toast.dismiss');

  const el = document.createElement('div');
  el.className = 'wts-toast';
  el.dataset.type = type;
  el.setAttribute('role', type === 'danger' ? 'alert' : 'status');

  const text = document.createElement('span');
  text.className = 'wts-toast-message';
  text.textContent = String(message ?? '');

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'wts-toast-close';
  close.setAttribute('aria-label', dismissLabel);
  close.textContent = '\u00d7';

  el.append(text, close);
  hostEl.append(el);

  let closed = false;
  let timer = null;

  const remove = () => {
    el.remove();
    if (hostEl.children.length === 0) {
      hostEl.remove();
      host = null;
    }
  };

  const dismiss = () => {
    if (closed) return;
    closed = true;
    if (timer) clearTimeout(timer);
    el.classList.add('is-leaving');
    let removed = false;
    const finish = () => {
      if (removed) return;
      removed = true;
      el.removeEventListener('animationend', finish);
      remove();
    };
    el.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 260);
  };

  close.addEventListener('click', dismiss);
  if (duration > 0) timer = setTimeout(dismiss, duration);

  return { element: el, dismiss };
}
