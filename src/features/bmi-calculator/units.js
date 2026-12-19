/**
 * Measurement units. Each unit declares its factor to the SI-style base unit
 * (kg for weight, cm for height). Add a unit by adding one entry here.
 */
export const WEIGHT_UNITS = Object.freeze({
  kg: { id: 'kg', toBase: 1 },
  lb: { id: 'lb', toBase: 0.45359237 }, // international avoirdupois pound (exact)
});

export const HEIGHT_UNITS = Object.freeze({
  cm: { id: 'cm', toBase: 1 },
  in: { id: 'in', toBase: 2.54 }, // international inch (exact)
});

function factor(table, unit, kind) {
  const entry = table[unit];
  if (!entry) throw new RangeError(`Unknown ${kind} unit "${unit}".`);
  return entry.toBase;
}

export const weightToKg = (value, unit) => value * factor(WEIGHT_UNITS, unit, 'weight');
export const kgToWeight = (kg, unit) => kg / factor(WEIGHT_UNITS, unit, 'weight');
export const heightToCm = (value, unit) => value * factor(HEIGHT_UNITS, unit, 'height');
export const cmToHeight = (cm, unit) => cm / factor(HEIGHT_UNITS, unit, 'height');
export const cmToMeters = (cm) => cm / 100;

export const convertWeight = (value, from, to) => kgToWeight(weightToKg(value, from), to);
export const convertHeight = (value, from, to) => cmToHeight(heightToCm(value, from), to);

/** Pseudo-unit for the input form: height typed as whole feet plus inches. Internally it is just inches. */
export const FEET_INCHES = 'ftin';
export const INCHES_PER_FOOT = 12;

/** Split centimetres into feet + inches (inches rounded to 1 dp, rolling over 11.95+ to the next foot). */
export function cmToFeetInches(cm) {
  const totalInches = cm / HEIGHT_UNITS.in.toBase;
  let feet = Math.floor(totalInches / INCHES_PER_FOOT);
  let inches = Math.round((totalInches - feet * INCHES_PER_FOOT) * 10) / 10;
  if (inches >= INCHES_PER_FOOT) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches };
}

export const feetInchesToCm = (feet, inches) => heightToCm(feet * INCHES_PER_FOOT + inches, 'in');
