import { formatNumber } from '../../core/i18n.js';

/** Round half-up to 1 decimal, tolerant of binary-float error (72.24999999 → 72.3 when the true value is 72.25). */
export const round1 = (value) => Math.round(value * 10 + 1e-9) / 10;

/** Display a weight / height with exactly one decimal, consistently across the result panel and reference table. */
export const fmt1 = (value) => formatNumber(round1(value), { min: 1, max: 1 });
