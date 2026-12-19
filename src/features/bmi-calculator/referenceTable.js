import { kgToWeight, cmToHeight, cmToMeters } from './units.js';
import { getStandard, DEFAULT_STANDARD_ID } from './standards.js';
import { t, formatNumber } from '../../core/i18n.js';
import { fmt1 } from './format.js';

/** Illustrative height used for the read-only reference table. */
export const REFERENCE_HEIGHT_CM = 170;
export const DEFAULT_TABLE_UNITS = Object.freeze({ weightUnit: 'kg', heightUnit: 'in' });

const num = fmt1;

/** Human-readable BMI range of a category, e.g. "Below 18.5", "18.5 – 24.9", "30 and above". */
export function bmiRangeLabel(category) {
  if (category.min === null) return t('bmi.range.below', { value: formatNumber(category.max) });
  if (category.max === null) return t('bmi.range.above', { value: formatNumber(category.min) });
  // Intervals are half-open, so the label's upper figure is one tenth below the next threshold (24.9 for 25).
  const upper = Math.round((category.max - 0.1) * 10) / 10;
  return `${formatNumber(category.min)} – ${formatNumber(upper)}`;
}

/**
 * Build the weight-range table for the reference height.
 * Weights are always derived from exactly 170 cm in kg and only then converted
 * to the display unit, so switching units never changes the underlying values.
 */
export function buildReferenceTable({ standardId = DEFAULT_STANDARD_ID, weightUnit = 'kg', heightUnit = 'in', heightCm = REFERENCE_HEIGHT_CM } = {}) {
  const standard = getStandard(standardId);
  const h2 = cmToMeters(heightCm) ** 2;
  const toWeight = (bmi) => kgToWeight(bmi * h2, weightUnit);

  const rows = standard.categories.map((category) => {
    let weightLabel;
    if (category.min === null) weightLabel = t('bmi.range.below', { value: num(toWeight(category.max)) });
    else if (category.max === null) weightLabel = t('bmi.range.above', { value: num(toWeight(category.min)) });
    else weightLabel = `${num(toWeight(category.min))} – ${num(toWeight(category.max))}`;
    return {
      id: category.id,
      color: category.color,
      label: t(category.labelKey),
      bmiLabel: bmiRangeLabel(category),
      weightLabel,
    };
  });

  return {
    standardId,
    weightUnit,
    heightUnit,
    heightLabel: `${num(cmToHeight(heightCm, heightUnit))} ${t(`bmi.units.${heightUnit}`)}`,
    rows,
  };
}
