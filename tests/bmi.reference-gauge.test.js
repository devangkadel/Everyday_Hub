import { describe, it, expect } from 'vitest';
import './setup.js';
import '../src/features/bmi-calculator/manifest.js'; // registers BMI messages
import { buildReferenceTable, bmiRangeLabel, REFERENCE_HEIGHT_CM, DEFAULT_TABLE_UNITS } from '../src/features/bmi-calculator/referenceTable.js';
import { getStandard } from '../src/features/bmi-calculator/standards.js';
import { bmiToAngle, bmiToFraction, renderGauge, updateGauge } from '../src/features/bmi-calculator/gauge.js';

const who = getStandard('who');

describe('reference table', () => {
  it('uses 170 cm and defaults to kg / inches', () => {
    expect(REFERENCE_HEIGHT_CM).toBe(170);
    expect(DEFAULT_TABLE_UNITS).toEqual({ weightUnit: 'kg', heightUnit: 'in' });
  });
  it('builds WHO rows at 170 cm in kg / inches', () => {
    const t = buildReferenceTable();
    expect(t.heightLabel).toBe('66.9 in');
    expect(t.rows.map((r) => r.id)).toEqual(['underweight', 'normal', 'overweight', 'obesity']);
    expect(t.rows.map((r) => r.bmiLabel)).toEqual(['Below 18.5', '18.5 – 24.9', '25 – 29.9', '30 and above']);
    expect(t.rows.map((r) => r.weightLabel)).toEqual(['Below 53.5', '53.5 – 72.3', '72.3 – 86.7', '86.7 and above']);
  });
  it('supports kg/cm', () => {
    const t = buildReferenceTable({ weightUnit: 'kg', heightUnit: 'cm' });
    expect(t.heightLabel).toBe('170.0 cm');
    expect(t.rows[1].weightLabel).toBe('53.5 – 72.3');
  });
  it('supports lbs/inches and lbs/cm, converting the same underlying weights', () => {
    const a = buildReferenceTable({ weightUnit: 'lb', heightUnit: 'in' });
    const b = buildReferenceTable({ weightUnit: 'lb', heightUnit: 'cm' });
    expect(a.rows.map((r) => r.weightLabel)).toEqual(['Below 117.9', '117.9 – 159.3', '159.3 – 191.1', '191.1 and above']);
    expect(b.rows.map((r) => r.weightLabel)).toEqual(a.rows.map((r) => r.weightLabel));
    expect(a.heightLabel).toBe('66.9 in');
    expect(b.heightLabel).toBe('170.0 cm');
  });
  it('is data-only (read-only) and does not mutate the standard', () => {
    const before = JSON.stringify(who);
    buildReferenceTable({ weightUnit: 'lb' });
    expect(JSON.stringify(who)).toBe(before);
    expect(Object.isFrozen(who)).toBe(true);
  });
  it('labels open-ended ranges', () => {
    expect(bmiRangeLabel(who.categories[0])).toBe('Below 18.5');
    expect(bmiRangeLabel(who.categories[3])).toBe('30 and above');
  });
});

describe('gauge geometry', () => {
  const scale = who.gauge;
  it('maps BMI to a 0–180° needle angle', () => {
    expect(bmiToAngle(10, scale)).toBe(0);
    expect(bmiToAngle(25, scale)).toBe(90);
    expect(bmiToAngle(40, scale)).toBe(180);
    expect(bmiToFraction(18.5, scale)).toBeCloseTo(0.2833, 3);
  });
  it('clamps values outside the scale', () => {
    expect(bmiToAngle(5, scale)).toBe(0);
    expect(bmiToAngle(80, scale)).toBe(180);
  });
  it('renders one coloured segment per category and moves the needle', () => {
    document.body.innerHTML = renderGauge(who);
    const svg = document.querySelector('.gauge');
    expect(svg.querySelectorAll('.gauge__segment')).toHaveLength(4);
    expect([...svg.querySelectorAll('.gauge__segment')].map((s) => s.getAttribute('stroke'))).toEqual(who.categories.map((c) => c.color));
    updateGauge(svg, { bmi: 25, standard: who, category: who.categories[2] });
    expect(svg.querySelector('.gauge__needle').style.transform).toBe('rotate(90deg)');
    expect(svg.querySelector('.is-active').dataset.category).toBe('overweight');
    expect(svg.getAttribute('aria-label')).toContain('25.00');
    updateGauge(svg, {});
    expect(svg.querySelector('.gauge__needle').style.transform).toBe('rotate(0deg)');
    expect(svg.querySelector('.is-active')).toBeNull();
  });
});
