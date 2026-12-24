/*
 * wts-ui code copy: click [data-wts-copy] inside or near a .wts-code block to
 * copy its <pre><code> text. Uses the async Clipboard API when available.
 */
import { getStrings } from '../i18n.js';

export async function copyCode(button) {
  if (!button) return false;
  const codeBlock = button.closest('.wts-code');
  const targetSelector = button.getAttribute('data-wts-copy');
  const target =
    (targetSelector && document.querySelector(targetSelector)) ??
    codeBlock?.querySelector('pre code') ??
    codeBlock?.querySelector('pre');
  const text = target?.textContent ?? '';
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    return false;
  }
  return true;
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', async (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('[data-wts-copy]');
    if (!button) return;
    const original = button.textContent;
    const ok = await copyCode(button);
    const strings = getStrings(document.documentElement.lang || undefined);
    button.textContent = ok ? strings['copy.copied'] : original;
    if (ok) {
      button.disabled = true;
      setTimeout(() => {
        button.textContent = strings['copy.label'];
        button.disabled = false;
      }, 1600);
    }
  });
}
