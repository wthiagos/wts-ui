/*
 * wts-ui theme switcher: dracula (default), dark, light, ubuntu.
 * Works by setting data-wts-theme on <html>; tokens are in themes.css.
 */
export const WTS_THEMES = ['dracula', 'dark', 'light', 'ubuntu'];

export function normalizeTheme(theme) {
  const value = String(theme ?? '').trim().toLowerCase();
  if (value === 'white' || value === 'light') return 'light';
  if (value === 'ubuntu-dark' || value === 'ubuntu') return 'ubuntu';
  if (value === 'dark') return 'dark';
  if (value === 'dracula') return 'dracula';
  return null;
}

export function setWtsTheme(theme) {
  const normalized = normalizeTheme(theme) ?? 'dracula';
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.wtsTheme = normalized;
  }
  return normalized;
}

export function getWtsTheme() {
  if (typeof document === 'undefined') return 'dracula';
  return normalizeTheme(document.documentElement.dataset.wtsTheme) ?? 'dracula';
}
