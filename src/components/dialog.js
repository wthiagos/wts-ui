/*
 * wts-ui dialog helpers for native <dialog class="wts-dialog">.
 * Declarative triggers:
 *   <button data-wts-dialog-open="my-dialog">Open</button>
 *   <dialog id="my-dialog" class="wts-dialog">...</dialog>
 *   <button data-wts-dialog-close>Close</button>
 */
export function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
}

export function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function') {
    if (dialog.open) dialog.close();
  } else {
    dialog.removeAttribute('open');
  }
}

function handleClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const opener = target.closest('[data-wts-dialog-open]');
  if (opener) {
    const id = opener.getAttribute('data-wts-dialog-open');
    const dialog = id ? document.getElementById(id) : null;
    if (dialog instanceof HTMLDialogElement || dialog?.tagName === 'DIALOG') {
      openDialog(dialog);
      return;
    }
  }

  const closer = target.closest('[data-wts-dialog-close]');
  if (closer) {
    const dialog = closer.closest('dialog');
    if (dialog) closeDialog(dialog);
    return;
  }

  if (target instanceof HTMLDialogElement && target.classList.contains('wts-dialog')) {
    closeDialog(target);
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', handleClick);
}
