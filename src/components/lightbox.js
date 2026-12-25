/*
 * wts-ui lightbox — native <dialog> media preview with optional side content.
 * Declarative usage:
 *   <button data-wts-lightbox="./photo.jpg" data-wts-lightbox-title="Photo"
 *           data-wts-lightbox-alt="Description">Open</button>
 * Programmatic usage:
 *   openLightbox({ src, alt, title, caption, side: node })
 * The dialog reuses .wts-dialog and the dialog open/close helpers.
 */
import { getStrings } from '../i18n.js';
import { openDialog, closeDialog } from './dialog.js';

let activeDialog = null;
let clickBound = false;

function clearActive(dialog) {
  if (activeDialog === dialog) activeDialog = null;
}

export function closeLightbox(options = {}) {
  if (!activeDialog) return;
  closeDialog(activeDialog, options);
}

export function openLightbox(options = {}) {
  if (typeof document === 'undefined') return null;
  const {
    src = '',
    alt = '',
    title = '',
    caption = '',
    side = null,
    locale = undefined,
    closeLabel = '',
  } = options;
  if (!src) return null;

  closeLightbox({ animate: false });

  const strings = getStrings(locale);
  const dialog = document.createElement('dialog');
  dialog.className = 'wts-dialog wts-lightbox';
  if (title || alt) dialog.setAttribute('aria-label', title || alt);

  const inner = document.createElement('div');
  inner.className = 'wts-dialog-inner wts-lightbox-inner';

  const header = document.createElement('div');
  header.className = 'wts-dialog-header wts-lightbox-header';
  const heading = document.createElement('h2');
  heading.className = 'wts-lightbox-title';
  heading.textContent = title || alt || '';
  if (!heading.textContent) heading.hidden = true;
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'wts-btn wts-btn-icon wts-btn-sm wts-btn-ghost wts-lightbox-close';
  closeButton.setAttribute('aria-label', closeLabel || strings['lightbox.close']);
  closeButton.textContent = '\u00d7';
  closeButton.addEventListener('click', () => closeDialog(dialog));
  header.append(heading, closeButton);

  const body = document.createElement('div');
  body.className = 'wts-dialog-body wts-lightbox-body';

  const media = document.createElement('figure');
  media.className = 'wts-lightbox-media';
  const image = document.createElement('img');
  image.src = src;
  image.alt = alt || title || '';
  media.append(image);
  if (caption) {
    const figcaption = document.createElement('figcaption');
    figcaption.className = 'wts-lightbox-caption';
    figcaption.textContent = caption;
    media.append(figcaption);
  }
  body.append(media);

  if (side && typeof side === 'object' && side.nodeType === 1) {
    const sideBox = document.createElement('div');
    sideBox.className = 'wts-lightbox-side';
    sideBox.append(side);
    body.classList.add('has-side');
    body.append(sideBox);
  }

  inner.append(header, body);
  dialog.append(inner);
  dialog.addEventListener('close', () => {
    clearActive(dialog);
    dialog.remove();
  });
  document.body.append(dialog);
  activeDialog = dialog;
  openDialog(dialog);
  closeButton.focus?.();
  return dialog;
}

function handleDocumentClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const trigger = target.closest('[data-wts-lightbox]');
  if (!trigger) return;
  const src = trigger.getAttribute('data-wts-lightbox');
  if (!src || src === 'true') return;
  event.preventDefault();
  openLightbox({
    src,
    alt: trigger.getAttribute('data-wts-lightbox-alt') || trigger.getAttribute('aria-label') || '',
    title: trigger.getAttribute('data-wts-lightbox-title') || '',
    caption: trigger.getAttribute('data-wts-lightbox-caption') || '',
    locale: trigger.getAttribute('lang') || undefined,
  });
}

export function enhanceLightboxes() {
  if (typeof document === 'undefined' || clickBound) return;
  clickBound = true;
  document.addEventListener('click', handleDocumentClick);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceLightboxes, { once: true });
  } else {
    enhanceLightboxes();
  }
}
