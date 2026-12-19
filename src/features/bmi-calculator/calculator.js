import { weightToKg, heightToCm, cmToMeters, FEET_INCHES, INCHES_PER_FOOT } from './units.js';
import { classify, getStandard, getHealthyCategory, DEFAULT_STANDARD_ID } from './standards.js';

/** Plausibility limits, expressed in base units (kg / cm). Anything outside is treated as a typo. */
export const LIMITS = Object.freeze({
  weightKg: { min: 2, max: 650 },
  heightCm: { min: 50, max: 275 },
});

/** BMI = weight (kg) / height (m)² – unrounded. */
export function computeBmi(weightKg, heightM) {
  return weightKg / (heightM * heightM);
}

/** Round half away from zero to 2 decimals (avoids binary-float artefacts like 1.005 → 1.00). */
export const roundBmi = (bmi) => Math.round((bmi + Number.EPSILON) * 100) / 100;

const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)$/;

/**
 * Parse user text into a number. Accepts "70", "70.5" and the decimal-comma
 * form "70,5" common in many regions. Rejects "1e3", "0x10", "abc", "", etc.
 * @returns {{ok:true,value:number}|{ok:false,code:'required'|'notNumber'|'negative'|'zero'}}
 */
export function parseNumericInput(raw) {
  const text = String(raw ?? '').trim();
  if (text === '') return { ok: false, code: 'required' };
  const normalised = /^[^.]*,[^.,]*$/.test(text) ? text.replace(',', '.') : text;
  if (!NUMBER_PATTERN.test(normalised)) return { ok: false, code: 'notNumber' };
  const value = Number(normalised);
  if (!Number.isFinite(value)) return { ok: false, code: 'notNumber' };
  if (value < 0) return { ok: false, code: 'negative' };
  if (value === 0) return { ok: false, code: 'zero' };
  return { ok: true, value };
}

function validateField(raw, unit, toBase, limits) {
  const parsed = parseNumericInput(raw);
  if (!parsed.ok) return { error: { code: parsed.code } };
  const base = toBase(parsed.value, unit);
  if (base < limits.min) return { error: { code: 'tooLow' } };
  if (base > limits.max) return { error: { code: 'tooHigh' } };
  return { base };
}

/**
 * Validate a height typed as feet + inches. Feet must be a whole number (0 allowed), inches may be
 * blank (= 0) or a number from 0 up to (not including) 12. Errors carry the offending `field`.
 */
function validateFeetInches(feetRaw, inchesRaw) {
  const feet = parseNumericInput(feetRaw);
  if (!feet.ok && feet.code !== 'zero') return { error: { code: feet.code, field: 'feet' } };
  const feetValue = feet.ok ? feet.value : 0;
  if (!Number.isInteger(feetValue)) return { error: { code: 'feetWhole', field: 'feet' } };

  let inchValue = 0;
  if (String(inchesRaw ?? '').trim() !== '') {
    const inches = parseNumericInput(inchesRaw);
    if (!inches.ok && inches.code !== 'zero') return { error: { code: inches.code, field: 'inches' } };
    inchValue = inches.ok ? inches.value : 0;
    if (inchValue >= INCHES_PER_FOOT) return { error: { code: 'inchesRange', field: 'inches' } };
  }

  const totalInches = feetValue * INCHES_PER_FOOT + inchValue;
  if (totalInches === 0) return { error: { code: 'zero', field: 'feet' } };
  const cm = heightToCm(totalInches, 'in');
  if (cm < LIMITS.heightCm.min) return { error: { code: 'tooLow', field: 'feet' } };
  if (cm > LIMITS.heightCm.max) return { error: { code: 'tooHigh', field: 'feet' } };
  return { base: cm };
}

/**
 * Validate raw form input. For `heightUnit: 'ftin'` pass `heightFeet` and `heightInches` instead of `height`.
 * Height errors may include a `field` ('feet' | 'inches') saying which box to highlight.
 * @returns {{valid:boolean, errors:{weight?:{code:string}, height?:{code:string}}, weightKg?:number, heightCm?:number}}
 */
export function validateInputs({ weight, weightUnit, height, heightUnit, heightFeet, heightInches }) {
  const w = validateField(weight, weightUnit, weightToKg, LIMITS.weightKg);
  const h =
    heightUnit === FEET_INCHES ? validateFeetInches(heightFeet, heightInches) : validateField(height, heightUnit, heightToCm, LIMITS.heightCm);
  const errors = {};
  if (w.error) errors.weight = w.error;
  if (h.error) errors.height = h.error;
  if (Object.keys(errors).length) return { valid: false, errors };
  return { valid: true, errors, weightKg: w.base, heightCm: h.base };
}

/**
 * Full calculation pipeline: validate → convert → BMI → classify.
 * Supports every weight-unit × height-unit combination.
 */
export function calculateBmi(input, { standardId = DEFAULT_STANDARD_ID } = {}) {
  const validation = validateInputs(input);
  if (!validation.valid) return { ok: false, errors: validation.errors };

  const standard = getStandard(standardId);
  const heightM = cmToMeters(validation.heightCm);
  const bmi = computeBmi(validation.weightKg, heightM);
  const healthy = getHealthyCategory(standard);
  const lowerBmi = healthy.min ?? 0;

  return {
    ok: true,
    standard,
    weightKg: validation.weightKg,
    heightCm: validation.heightCm,
    bmi,
    bmiRounded: roundBmi(bmi),
    category: classify(bmi, standard),
    healthyBmi: { min: healthy.min, max: healthy.max },
    healthyWeightKg: {
      min: lowerBmi * heightM * heightM,
      max: healthy.max === null ? null : healthy.max * heightM * heightM,
    },
  };
}
