/**
 * Minimal i18n layer.
 *
 * - Messages are registered per locale, and are namespaced by convention
 *   (e.g. `bmi.form.weight`). Each feature registers its OWN messages, so the
 *   core never needs to know about individual tools.
 * - Missing keys fall back to the default locale, then to the key itself.
 *   Because of that last fallback, registry metadata may hold either a message
 *   key or plain text.
 */
export const DEFAULT_LOCALE = 'en';

const catalogs = {};
let currentLocale = DEFAULT_LOCALE;

function flatten(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object') flatten(value, path, out);
    else out[path] = String(value);
  }
  return out;
}

export function registerMessages(locale, messages) {
  catalogs[locale] = { ...(catalogs[locale] ?? {}), ...flatten(messages) };
}

export function setLocale(locale) {
  currentLocale = locale;
  if (typeof document !== 'undefined') document.documentElement.lang = locale;
}

export function getLocale() {
  return currentLocale;
}

export function t(key, params = {}) {
  const message = catalogs[currentLocale]?.[key] ?? catalogs[DEFAULT_LOCALE]?.[key] ?? key;
  return message.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

/** Locale-aware number formatting. */
export function formatNumber(value, { min = 0, max = 2 } = {}) {
  return new Intl.NumberFormat(currentLocale, {
    minimumFractionDigits: min,
    maximumFractionDigits: max,
  }).format(value);
}
