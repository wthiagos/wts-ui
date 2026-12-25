/*
 * Numeric input sanitation helper.
 * Keeps digits, an optional leading sign and one decimal separator (comma or
 * dot), enforcing decimal places and an optional integer-digit limit.
 * Works with sanitizeNumericInput(raw, decimals, maxIntDigits) or
 * sanitizeNumericInput(raw, { decimals, maxIntDigits, allowNegative }).
 */
function normalizeOptions(decimalsOrOptions, legacyMaxIntDigits) {
  if (decimalsOrOptions && typeof decimalsOrOptions === 'object') {
    return {
      decimals: Number.isInteger(decimalsOrOptions.decimals) ? decimalsOrOptions.decimals : 0,
      maxIntDigits: Number.isInteger(decimalsOrOptions.maxIntDigits)
        ? decimalsOrOptions.maxIntDigits
        : null,
      allowNegative: Boolean(decimalsOrOptions.allowNegative),
    };
  }
  const decimals = Number.isInteger(decimalsOrOptions) ? decimalsOrOptions : 0;
  return {
    decimals,
    maxIntDigits: Number.isInteger(legacyMaxIntDigits) ? legacyMaxIntDigits : null,
    allowNegative: false,
  };
}

export function sanitizeNumericInput(raw, decimalsOrOptions = 0, legacyMaxIntDigits = null) {
  const { decimals, maxIntDigits, allowNegative } = normalizeOptions(
    decimalsOrOptions,
    legacyMaxIntDigits
  );
  const text = String(raw ?? '');
  const places = Math.max(0, decimals);

  if (places === 0) {
    let digits = text.replace(/\D+/g, '');
    if (maxIntDigits != null) digits = digits.slice(0, maxIntDigits);
    if (allowNegative && digits && text.trimStart().startsWith('-')) return `-${digits}`;
    return digits;
  }

  let out = '';
  let separator = '';
  let decimalCount = 0;
  let intCount = 0;
  const leadingSign = allowNegative && text.trimStart().startsWith('-');

  for (const ch of text) {
    if (ch >= '0' && ch <= '9') {
      if (separator) {
        if (decimalCount < places) {
          out += ch;
          decimalCount += 1;
        }
      } else if (maxIntDigits == null || intCount < maxIntDigits) {
        out += ch;
        intCount += 1;
      }
    } else if (!separator && (ch === ',' || ch === '.') && places > 0) {
      separator = ch;
      out += ch;
    }
  }

  if (leadingSign && out) return `-${out}`;
  return out;
}
