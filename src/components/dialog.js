/*
 * wts-ui dialog helpers for native <dialog class="wts-dialog">.
 * Declarative triggers:
 *   <button data-wts-dialog-open="my-dialog">Open</button>
 *   <dialog id="my-dialog" class="wts-dialog">...</dialog>
 *   <button data-wts-dialog-close>Close</button>
 * Opening and closing are animated (closing respects prefers-reduced-motion).
 */
function reduceMotion() {
  return (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function openDialog(dialog) {
  if (!dialog) return;
  dialog.classList.remove('is-closing');
  dialog._wtsClosing = false;
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
}

export function closeDialog(dialog, options = {}) {
  if (!dialog) return;
  const immediate = options.animate === false || reduceMotion() || typeof dialog.close !== 'function';
  if (!dialog.open || immediate) {
    if (dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    return;
  }
  if (dialog._wtsClosing) return;
  if (!dialog.classList.contains('wts-dialog') && !dialog.classList.contains('wts-command')) {
    dialog.close();
    return;
  }
  dialog._wtsClosing = true;
  dialog.classList.add('is-closing');

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    dialog.removeEventListener('animationend', onEnd);
    dialog.classList.remove('is-closing');
    dialog._wtsClosing = false;
    if (dialog.open) dialog.close();
  };
  const onEnd = (event) => {
    if (event.target === dialog) finish();
  };
  dialog.addEventListener('animationend', onEnd);
  setTimeout(finish, 240);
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

function handleCancel(event) {
  const dialog = event.target;
  if (!(dialog instanceof HTMLDialogElement)) return;
  if (!dialog.classList.contains('wts-dialog')) return;
  event.preventDefault();
  closeDialog(dialog);
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', handleClick);
  document.addEventListener('cancel', handleCancel, true);
}
