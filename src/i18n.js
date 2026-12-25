/*
 * wts-ui locale primitives — pt-BR and en-US.
 * Components fall back to <html lang="..."> (or navigator.language) and refresh
 * when the host calls setWtsLocale() or updates the component's locale attr.
 */
export const WTS_LOCALES = ['pt-BR', 'en-US'];

const STRINGS = {
  'pt-BR': {
    'toast.dismiss': 'Fechar',
    'sidebar.menu': 'Menu',
    'sidebar.close': 'Fechar',
    'fab.label': 'Ações',
    'carousel.label': 'Carrossel',
    'carousel.prev': 'Anterior',
    'carousel.next': 'Próximo',
    'carousel.dot': 'Ir para o item',
    'carousel.slide': '{label} — {index}/{total}',
    'command.label': 'Paleta de comandos',
    'command.placeholder': 'Buscar comandos…',
    'command.empty': 'Nenhum comando encontrado',
    'otp.label': 'Código de verificação',
    'otp.digit': '{label} — dígito {index} de {total}',
    'dropzone.label': 'Arraste arquivos ou clique para escolher',
    'dropzone.hint': 'Ou solte os arquivos aqui',
    'dropzone.input': 'Selecionar arquivos',
    'calendar.label': 'Calendário',
    'calendar.prev': 'Mês anterior',
    'calendar.next': 'Próximo mês',
    'calendar.month': 'Mês',
    'calendar.year': 'Ano',
    'calendar.monthDialog': 'Selecionar mês',
    'calendar.yearDialog': 'Selecionar ano',
    'calendar.close': 'Fechar',
    'calendar.prevYears': '12 anos anteriores',
    'calendar.nextYears': 'Próximos 12 anos',
    'calendar.clear': 'Limpar data',
    'calendar.marked': 'Dia com registro',
    'lightbox.title': 'Visualizar imagem',
    'lightbox.close': 'Fechar imagem',
    'pie.label': 'Gráfico de pizza',
    'collapse.default': 'Detalhes',
    'color.label': 'Seletor de cores',
    'color.area': 'Saturação e brilho',
    'color.hue': 'Matiz',
    'color.hex': 'Valor hexadecimal',
    'color.presets': 'Cores rápidas',
    'color.close': 'Fechar',
    'datePicker.label': 'Selecionar data',
    'datePicker.placeholder': 'Escolha uma data',
    'datePicker.clear': 'Limpar data',
    'hourPicker.label': 'Selecionar hora',
    'hourPicker.placeholder': 'Escolha uma hora',
    'hourPicker.clear': 'Limpar hora',
    'picker.today': 'Hoje',
    'picker.clear': 'Limpar',
    'picker.close': 'Fechar',
    'sortable.handle': 'Reordenar',
    'select.label': 'Selecionar',
    'select.placeholder': 'Selecione…',
    'select.empty': 'Nenhuma opção disponível',
    'autocomplete.label': 'Buscar',
    'autocomplete.empty': 'Nenhuma sugestão',
    'autocomplete.list': 'Sugestões de {label}',
    'copy.label': 'Copiar',
    'copy.copied': 'Copiado',
    'infinite.loading': 'Carregando…',
  },
  'en-US': {
    'toast.dismiss': 'Dismiss',
    'sidebar.menu': 'Menu',
    'sidebar.close': 'Close',
    'fab.label': 'Actions',
    'carousel.label': 'Carousel',
    'carousel.prev': 'Previous',
    'carousel.next': 'Next',
    'carousel.dot': 'Go to item',
    'carousel.slide': '{label} — {index}/{total}',
    'command.label': 'Command palette',
    'command.placeholder': 'Search commands…',
    'command.empty': 'No commands found',
    'otp.label': 'Verification code',
    'otp.digit': '{label} — digit {index} of {total}',
    'dropzone.label': 'Drag files here or click to browse',
    'dropzone.hint': 'Or drop files here',
    'dropzone.input': 'Choose files',
    'calendar.label': 'Calendar',
    'calendar.prev': 'Previous month',
    'calendar.next': 'Next month',
    'calendar.month': 'Month',
    'calendar.year': 'Year',
    'calendar.monthDialog': 'Select month',
    'calendar.yearDialog': 'Select year',
    'calendar.close': 'Close',
    'calendar.prevYears': 'Previous 12 years',
    'calendar.nextYears': 'Next 12 years',
    'calendar.clear': 'Clear date',
    'calendar.marked': 'Day with entries',
    'lightbox.title': 'Image preview',
    'lightbox.close': 'Close image',
    'pie.label': 'Pie chart',
    'collapse.default': 'Details',
    'color.label': 'Color picker',
    'color.area': 'Saturation and brightness',
    'color.hue': 'Hue',
    'color.hex': 'Hex value',
    'color.presets': 'Quick colors',
    'color.close': 'Close',
    'datePicker.label': 'Select date',
    'datePicker.placeholder': 'Choose a date',
    'datePicker.clear': 'Clear date',
    'hourPicker.label': 'Select hour',
    'hourPicker.placeholder': 'Choose an hour',
    'hourPicker.clear': 'Clear hour',
    'picker.today': 'Today',
    'picker.clear': 'Clear',
    'picker.close': 'Close',
    'sortable.handle': 'Reorder',
    'select.label': 'Select',
    'select.placeholder': 'Select…',
    'select.empty': 'No options available',
    'autocomplete.label': 'Search',
    'autocomplete.empty': 'No suggestions',
    'autocomplete.list': 'Suggestions for {label}',
    'copy.label': 'Copy',
    'copy.copied': 'Copied',
    'infinite.loading': 'Loading…',
  },
};

export function normalizeLocale(locale) {
  const value = String(locale ?? '').trim().toLowerCase().replace('_', '-');
  if (value.startsWith('pt')) return 'pt-BR';
  if (value.startsWith('en')) return 'en-US';
  return null;
}

export function resolveLocale(locale) {
  const explicit = normalizeLocale(locale);
  if (explicit) return explicit;
  if (typeof document !== 'undefined') {
    const docLocale = normalizeLocale(document.documentElement?.lang);
    if (docLocale) return docLocale;
  }
  if (typeof navigator !== 'undefined') {
    const navLocale = normalizeLocale(navigator.language);
    if (navLocale) return navLocale;
  }
  return 'pt-BR';
}

export function getStrings(locale) {
  return STRINGS[resolveLocale(locale)];
}

export function translate(locale, key, values = {}) {
  const template = getStrings(locale)[key] ?? key;
  return String(template).replace(/\{(\w+)\}/g, (_, name) =>
    values[name] === undefined ? `{${name}}` : String(values[name])
  );
}

export function setWtsLocale(locale) {
  const normalized = normalizeLocale(locale) ?? 'pt-BR';
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
    document.dispatchEvent(
      new CustomEvent('wts-locale-change', { detail: { locale: normalized } })
    );
  }
  return normalized;
}

export function watchWtsLocale(element, callback) {
  if (typeof document === 'undefined') return () => {};
  const handler = () => callback(resolveLocale(element?.getAttribute?.('locale')));
  document.addEventListener('wts-locale-change', handler);
  return () => document.removeEventListener('wts-locale-change', handler);
}
