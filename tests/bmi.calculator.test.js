import { describe, it, expect } from 'vitest';
import './setup.js';
import { calculateBmi, computeBmi, roundBmi, parseNumericInput, validateInputs, LIMITS } from '../src/features/bmi-calculator/calculator.js';
import { weightToKg, kgToWeight, heightToCm, cmToHeight, convertWeight, convertHeight, cmToFeetInches, feetInchesToCm } from '../src/features/bmi-calculator/units.js';

describe('unit conversions', () => {
  it('converts pounds to kilograms using the exact factor', () => {
    expect(weightToKg(1, 'lb')).toBeCloseTo(0.45359237, 10);
    expect(weightToKg(154.32358, 'lb')).toBeCloseTo(70, 4);
    expect(weightToKg(70, 'kg')).toBe(70);
  });
  it('converts kilograms to pounds', () => {
    expect(kgToWeight(70, 'lb')).toBeCloseTo(154.3236, 3);
    expect(kgToWeight(1, 'kg')).toBe(1);
  });
  it('converts inches to centimetres using the exact factor', () => {
    expect(heightToCm(1, 'in')).toBe(2.54);
    expect(heightToCm(66.9291339, 'in')).toBeCloseTo(170, 4);
    expect(heightToCm(170, 'cm')).toBe(170);
  });
  it('converts centimetres to inches', () => {
    expect(cmToHeight(170, 'in')).toBeCloseTo(66.929, 3);
  });
  it('round-trips between units', () => {
    expect(convertWeight(convertWeight(81.5, 'kg', 'lb'), 'lb', 'kg')).toBeCloseTo(81.5, 10);
    expect(convertHeight(convertHeight(172.5, 'cm', 'in'), 'in', 'cm')).toBeCloseTo(172.5, 10);
  });
  it('throws on unknown units', () => {
    expect(() => weightToKg(1, 'stone')).toThrow(RangeError);
    expect(() => heightToCm(1, 'ft')).toThrow(RangeError);
  });
});

describe('BMI calculation accuracy', () => {
  it('computes weight(kg) / height(m)^2', () => {
    expect(computeBmi(70, 1.7)).toBeCloseTo(24.2215, 4);
    expect(computeBmi(100, 2)).toBe(25);
  });
  it('rounds to two decimal places', () => {
    expect(roundBmi(24.221453)).toBe(24.22);
    expect(roundBmi(18.4999)).toBe(18.5);
    expect(roundBmi(1.005)).toBe(1.01);
  });
  it('matches a worked example (70 kg, 170 cm → 24.22)', () => {
    const r = calculateBmi({ weight: '70', weightUnit: 'kg', height: '170', heightUnit: 'cm' });
    expect(r.ok).toBe(true);
    expect(r.bmiRounded).toBe(24.22);
  });
});

describe('all unit combinations give the same BMI for the same person', () => {
  // 70 kg == 154.3235835 lb ; 170 cm == 66.92913386 in
  const lb = 70 / 0.45359237;
  const inch = 170 / 2.54;
  const combos = [
    ['kg', 'cm', 70, 170],
    ['kg', 'in', 70, inch],
    ['lb', 'cm', lb, 170],
    ['lb', 'in', lb, inch],
  ];
  it.each(combos)('weight in %s, height in %s', (wu, hu, w, h) => {
    const r = calculateBmi({ weight: String(w), weightUnit: wu, height: String(h), heightUnit: hu });
    expect(r.ok).toBe(true);
    expect(r.bmi).toBeCloseTo(24.2215, 3);
    expect(r.bmiRounded).toBe(24.22);
    expect(r.category.id).toBe('normal');
  });
  it('uses the well-known imperial formula 703 × lb / in² (approximately)', () => {
    const r = calculateBmi({ weight: '154', weightUnit: 'lb', height: '67', heightUnit: 'in' });
    expect(r.bmi).toBeCloseTo((703.0696 * 154) / 67 ** 2, 3);
  });
});

describe('input parsing', () => {
  it.each([['70', 70], ['70.5', 70.5], [' 70 ', 70], ['.5', 0.5], ['70.', 70], ['70,5', 70.5], ['+70', 70]])('accepts %j', (raw, value) => {
    expect(parseNumericInput(raw)).toEqual({ ok: true, value });
  });
  it.each([
    ['', 'required'], ['   ', 'required'], [null, 'required'], [undefined, 'required'],
    ['abc', 'notNumber'], ['12abc', 'notNumber'], ['1e3', 'notNumber'], ['0x10', 'notNumber'], ['1.2.3', 'notNumber'], ['NaN', 'notNumber'], ['Infinity', 'notNumber'], ['1,234,5', 'notNumber'], ['--5', 'notNumber'],
    ['-5', 'negative'], ['-0.1', 'negative'],
    ['0', 'zero'], ['0.0', 'zero'], ['-0', 'zero'],
  ])('rejects %j as %s', (raw, code) => {
    expect(parseNumericInput(raw)).toEqual({ ok: false, code });
  });
});

describe('validation', () => {
  const base = { weight: '70', weightUnit: 'kg', height: '170', heightUnit: 'cm' };
  it('accepts valid input and returns base units', () => {
    const v = validateInputs(base);
    expect(v.valid).toBe(true);
    expect(v.weightKg).toBe(70);
    expect(v.heightCm).toBe(170);
  });
  it('reports both fields at once', () => {
    const v = validateInputs({ ...base, weight: '', height: '-3' });
    expect(v.valid).toBe(false);
    expect(v.errors.weight.code).toBe('required');
    expect(v.errors.height.code).toBe('negative');
  });
  it('flags unrealistic values at the limits (kg/cm)', () => {
    expect(validateInputs({ ...base, weight: '1.9' }).errors.weight.code).toBe('tooLow');
    expect(validateInputs({ ...base, weight: String(LIMITS.weightKg.min) }).valid).toBe(true);
    expect(validateInputs({ ...base, weight: String(LIMITS.weightKg.max) }).valid).toBe(true);
    expect(validateInputs({ ...base, weight: '650.1' }).errors.weight.code).toBe('tooHigh');
    expect(validateInputs({ ...base, height: '49' }).errors.height.code).toBe('tooLow');
    expect(validateInputs({ ...base, height: '276' }).errors.height.code).toBe('tooHigh');
  });
  it('applies limits after converting from imperial units', () => {
    expect(validateInputs({ ...base, weight: '5000', weightUnit: 'lb' }).errors.weight.code).toBe('tooHigh');
    expect(validateInputs({ ...base, weight: '150', weightUnit: 'lb' }).valid).toBe(true);
    expect(validateInputs({ ...base, height: '10', heightUnit: 'in' }).errors.height.code).toBe('tooLow');
    expect(validateInputs({ ...base, height: '500', heightUnit: 'in' }).errors.height.code).toBe('tooHigh');
  });
  it('calculateBmi returns errors rather than a result for bad input', () => {
    const r = calculateBmi({ ...base, weight: 'abc' });
    expect(r.ok).toBe(false);
    expect(r.errors.weight.code).toBe('notNumber');
    expect(r.bmi).toBeUndefined();
  });
});

describe('healthy ranges', () => {
  it('derives the healthy weight range for the height', () => {
    const r = calculateBmi({ weight: '70', weightUnit: 'kg', height: '170', heightUnit: 'cm' });
    expect(r.healthyBmi).toEqual({ min: 18.5, max: 25 });
    expect(r.healthyWeightKg.min).toBeCloseTo(18.5 * 1.7 ** 2, 6);
    expect(r.healthyWeightKg.max).toBeCloseTo(25 * 1.7 ** 2, 6);
  });
});

describe('feet and inches height input', () => {
  const base = { weight: '70', weightUnit: 'kg', heightUnit: 'ftin' };
  it('converts between cm and feet + inches', () => {
    expect(cmToFeetInches(170)).toEqual({ feet: 5, inches: 6.9 });
    expect(cmToFeetInches(182.88)).toEqual({ feet: 6, inches: 0 });
    expect(cmToFeetInches(152.4)).toEqual({ feet: 5, inches: 0 });
    expect(cmToFeetInches(182.85)).toEqual({ feet: 6, inches: 0 }); // 11.99 in rolls over to the next foot
    expect(feetInchesToCm(5, 7)).toBeCloseTo(170.18, 6);
    expect(feetInchesToCm(0, 12)).toBeCloseTo(30.48, 6);
  });
  it('gives the same BMI as the equivalent total inches', () => {
    const a = calculateBmi({ ...base, heightFeet: '5', heightInches: '7' });
    const b = calculateBmi({ weight: '70', weightUnit: 'kg', height: '67', heightUnit: 'in' });
    expect(a.ok).toBe(true);
    expect(a.bmi).toBeCloseTo(b.bmi, 10);
    expect(a.heightCm).toBeCloseTo(170.18, 6);
  });
  it('works with pounds too and treats blank inches as 0', () => {
    const r = calculateBmi({ weight: '154', weightUnit: 'lb', heightUnit: 'ftin', heightFeet: '5', heightInches: '' });
    expect(r.ok).toBe(true);
    expect(r.heightCm).toBeCloseTo(152.4, 6);
  });
  it('allows 0 feet when inches make a plausible height, accepts decimals in inches', () => {
    expect(validateInputs({ ...base, heightFeet: '0', heightInches: '11.5' }).errors.height?.code).toBe('tooLow');
    expect(validateInputs({ ...base, heightFeet: '5', heightInches: '7.5' }).valid).toBe(true);
    expect(validateInputs({ ...base, heightFeet: '5', heightInches: '11.99' }).valid).toBe(true);
  });
  it.each([
    ['', '7', 'required', 'feet'], ['x', '7', 'notNumber', 'feet'], ['-5', '7', 'negative', 'feet'], ['5.5', '0', 'feetWhole', 'feet'],
    ['5', 'x', 'notNumber', 'inches'], ['5', '-1', 'negative', 'inches'], ['5', '12', 'inchesRange', 'inches'], ['5', '30', 'inchesRange', 'inches'],
    ['0', '0', 'zero', 'feet'], ['0', '10', 'tooLow', 'feet'], ['10', '0', 'tooHigh', 'feet'],
  ])('rejects %j ft %j in as %s on the %s box', (f, i, code, field) => {
    const v = validateInputs({ ...base, heightFeet: f, heightInches: i });
    expect(v.valid).toBe(false);
    expect(v.errors.height).toEqual({ code, field });
  });
});
