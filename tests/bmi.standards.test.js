import { describe, it, expect } from 'vitest';
import './setup.js';
import { classify, getStandard, registerStandard, listStandards, DEFAULT_STANDARD_ID } from '../src/features/bmi-calculator/standards.js';
import { calculateBmi } from '../src/features/bmi-calculator/calculator.js';

describe('WHO classification boundaries', () => {
  it('defaults to WHO', () => {
    expect(DEFAULT_STANDARD_ID).toBe('who');
    expect(getStandard().id).toBe('who');
  });
  it.each([
    [10, 'underweight'], [18.49, 'underweight'], [18.4999999, 'underweight'],
    [18.5, 'normal'], [22, 'normal'], [24.9, 'normal'], [24.99999, 'normal'],
    [25, 'overweight'], [27, 'overweight'], [29.9, 'overweight'], [29.99999, 'overweight'],
    [30, 'obesity'], [35, 'obesity'], [60, 'obesity'],
  ])('BMI %s → %s', (bmi, id) => {
    expect(classify(bmi).id).toBe(id);
  });
  it('classifies on the unrounded value (24.996 displays as 25.00 but is still Normal)', () => {
    // 24.996 * 1.7² kg at 170 cm
    const r = calculateBmi({ weight: String(24.996 * 2.89), weightUnit: 'kg', height: '170', heightUnit: 'cm' });
    expect(r.bmiRounded).toBe(25);
    expect(r.category.id).toBe('normal');
  });
  it('hits exact boundaries through the full pipeline', () => {
    const at = (bmi) => calculateBmi({ weight: String(bmi * 4), weightUnit: 'kg', height: '200', heightUnit: 'cm' }).category.id; // h² = 4
    expect(at(18.5)).toBe('normal');
    expect(at(25)).toBe('overweight');
    expect(at(30)).toBe('obesity');
  });
  it.each([0, -1, NaN, Infinity])('rejects invalid BMI %s', (bad) => {
    expect(() => classify(bad)).toThrow(RangeError);
  });
  it('throws for an unknown standard', () => {
    expect(() => getStandard('nope')).toThrow(RangeError);
  });
});

describe('configurable standards', () => {
  const regional = {
    id: 'test-regional',
    nameKey: 'x', gauge: { min: 10, max: 40 },
    categories: [
      { id: 'low', min: null, max: 18.5, color: '#000', labelKey: 'a', interpretationKey: 'a' },
      { id: 'ok', min: 18.5, max: 23, healthy: true, color: '#000', labelKey: 'a', interpretationKey: 'a' },
      { id: 'risk', min: 23, max: 27.5, color: '#000', labelKey: 'a', interpretationKey: 'a' },
      { id: 'high', min: 27.5, max: null, color: '#000', labelKey: 'a', interpretationKey: 'a' },
    ],
  };
  it('can register an additional standard without affecting WHO', () => {
    registerStandard(regional);
    expect(listStandards().map((s) => s.id)).toContain('test-regional');
    expect(classify(24, 'test-regional').id).toBe('risk');
    expect(classify(24, 'who').id).toBe('normal'); // thresholds are never mixed
    expect(calculateBmi({ weight: '70', weightUnit: 'kg', height: '170', heightUnit: 'cm' }, { standardId: 'test-regional' }).category.id).toBe('risk');
  });
  it('rejects non-contiguous, closed-ended or healthy-less standards', () => {
    const clone = (patch) => ({ ...regional, id: 'bad', ...patch });
    const cats = regional.categories;
    expect(() => registerStandard(clone({ categories: [cats[0], { ...cats[1], min: 19 }, cats[2], cats[3]] }))).toThrow(/contiguous/);
    expect(() => registerStandard(clone({ categories: [{ ...cats[0], min: 5 }, ...cats.slice(1)] }))).toThrow(/open-ended/);
    expect(() => registerStandard(clone({ categories: cats.map((c) => ({ ...c, healthy: false })) }))).toThrow(/healthy/);
    expect(() => registerStandard(clone({ gauge: { min: 20, max: 40 } }))).toThrow(/gauge/);
  });
});
