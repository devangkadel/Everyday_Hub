/**
 * BMI classification standards.
 *
 * Each standard is a self-contained, ordered list of half-open intervals
 * [min, max). Thresholds of different standards are NEVER mixed: classify()
 * only ever reads the one standard it is given.
 *
 * To add a regional standard, call registerStandard({...}) from its own file
 * (see CLAUDE.md) – nothing here needs to be edited. Text for `nameKey`,
 * `labelKey` and `interpretationKey` is supplied through i18n messages.
 */

const standards = new Map();

export const DEFAULT_STANDARD_ID = 'who';

export function registerStandard(standard) {
  const { id, categories, gauge } = standard;
  if (!id) throw new Error('BMI standard needs an id.');
  if (!Array.isArray(categories) || categories.length < 2) throw new Error(`Standard "${id}" needs at least two categories.`);
  if (categories[0].min !== null) throw new Error(`Standard "${id}": first category must be open-ended below (min: null).`);
  if (categories.at(-1).max !== null) throw new Error(`Standard "${id}": last category must be open-ended above (max: null).`);
  for (let i = 0; i < categories.length - 1; i += 1) {
    if (categories[i].max !== categories[i + 1].min) {
      throw new Error(`Standard "${id}": categories must be contiguous (gap/overlap after "${categories[i].id}").`);
    }
    if (!(categories[i].max > (categories[i].min ?? -Infinity))) {
      throw new Error(`Standard "${id}": thresholds must be strictly ascending.`);
    }
  }
  if (!categories.some((c) => c.healthy)) throw new Error(`Standard "${id}" must flag one category as healthy.`);
  if (!gauge || !(gauge.min < categories[0].max) || !(gauge.max > categories.at(-1).min)) {
    throw new Error(`Standard "${id}": gauge range must enclose all thresholds.`);
  }
  standards.set(id, Object.freeze({ ...standard }));
  return standards.get(id);
}

export function getStandard(id = DEFAULT_STANDARD_ID) {
  const standard = standards.get(id);
  if (!standard) throw new RangeError(`Unknown BMI standard "${id}".`);
  return standard;
}

export const listStandards = () => [...standards.values()];

/** Classify a BMI value. Uses the UNROUNDED value so e.g. 24.96 is never pushed into "overweight" by display rounding. */
export function classify(bmi, standardOrId = DEFAULT_STANDARD_ID) {
  if (!Number.isFinite(bmi) || bmi <= 0) throw new RangeError('BMI must be a positive, finite number.');
  const standard = typeof standardOrId === 'string' ? getStandard(standardOrId) : standardOrId;
  return standard.categories.find((c) => (c.min === null || bmi >= c.min) && (c.max === null || bmi < c.max));
}

export const getHealthyCategory = (standard) => standard.categories.find((c) => c.healthy);

/** WHO international adult classification (default). */
registerStandard({
  id: 'who',
  nameKey: 'bmi.standards.who.name',
  sourceKey: 'bmi.standards.who.source',
  gauge: { min: 10, max: 40 },
  categories: [
    { id: 'underweight', min: null, max: 18.5, color: '#1d4ed8', labelKey: 'bmi.categories.underweight.label', interpretationKey: 'bmi.categories.underweight.interpretation' },
    { id: 'normal', min: 18.5, max: 25, color: '#15803d', healthy: true, labelKey: 'bmi.categories.normal.label', interpretationKey: 'bmi.categories.normal.interpretation' },
    { id: 'overweight', min: 25, max: 30, color: '#b45309', labelKey: 'bmi.categories.overweight.label', interpretationKey: 'bmi.categories.overweight.interpretation' },
    { id: 'obesity', min: 30, max: null, color: '#b91c1c', labelKey: 'bmi.categories.obesity.label', interpretationKey: 'bmi.categories.obesity.interpretation' },
  ],
});
