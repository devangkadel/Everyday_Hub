const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for safe interpolation into HTML strings. */
export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

let counter = 0;
/** Unique, stable-per-call id for label/aria wiring. */
export const uid = (prefix = 'id') => `${prefix}-${++counter}`;
