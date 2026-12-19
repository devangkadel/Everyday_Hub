import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import './setup.js';
import '../src/features/bmi-calculator/manifest.js';
import { mount } from '../src/features/bmi-calculator/index.js';

let root;
let unmount;
const $ = (s) => root.querySelector(s);
const fill = (w, h) => {
  const [wi, hi] = root.querySelectorAll('input[name]');
  wi.value = w;
  hi.value = h;
};
const submit = () => $('#bmi-form').requestSubmit();
const selectUnit = (select, value) => {
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
};

beforeEach(() => {
  document.body.innerHTML = '<div id="root"></div>';
  root = document.getElementById('root');
  unmount = mount(root);
});
afterEach(() => unmount());

describe('BMI calculator UI', () => {
  it('shows the empty state, formula, reference table and disclaimer', () => {
    expect($('.result__empty')).not.toBeNull();
    expect($('.formula').textContent).toContain('weight (kg) ÷ height (m)²');
    expect($('.disclaimer').textContent).toMatch(/screening tool, not a diagnosis/);
    expect(root.querySelectorAll('.ref-table tbody tr')).toHaveLength(4);
  });
  it('calculates, classifies and moves the needle', () => {
    fill('70', '170');
    submit();
    expect($('#bmi-value').textContent).toBe('24.22');
    expect($('.category-badge').textContent).toBe('Normal Weight');
    expect($('.result__facts').textContent).toContain('18.5 – 24.9');
    expect($('.result__facts').textContent).toContain('53.5 – 72.3 kg');
    expect($('.gauge__needle').style.transform).toMatch(/^rotate\(8\d\.\d+deg\)$/);
  });
  it('shows validation errors for empty, zero, negative, non-numeric and unrealistic input', () => {
    const cases = [['', '170', /enter your weight/i], ['0', '170', /greater than zero/i], ['-5', '170', /cannot be negative/i], ['abc', '170', /must be a number/i], ['5000', '170', /too high/i], ['70', '10', /too low/i]];
    for (const [w, h, message] of cases) {
      fill(w, h);
      submit();
      expect(root.querySelector('.is-invalid ~ .invalid-feedback, .invalid-feedback').textContent + root.textContent).toMatch(message);
      expect($('.result__empty')).not.toBeNull(); // no result is shown
    }
  });
  it('flags invalid fields for assistive tech and clears errors when typing', () => {
    fill('', 'abc');
    submit();
    const [wi, hi] = root.querySelectorAll('input[name]');
    expect(wi.getAttribute('aria-invalid')).toBe('true');
    expect(hi.getAttribute('aria-invalid')).toBe('true');
    wi.dispatchEvent(new Event('input'));
    expect(wi.hasAttribute('aria-invalid')).toBe(false);
  });
  it('converts the entered value automatically when the unit changes', () => {
    fill('70', '170');
    const [wu, hu] = root.querySelectorAll('.unit-select');
    selectUnit(wu, 'lb');
    selectUnit(hu, 'ftin');
    const [wi, hi] = root.querySelectorAll('input[name]');
    expect(wi.value).toBe('154.32');
    expect($('input[name="feet"]').value).toBe('5');
    expect($('input[name="inches"]').value).toBe('6.9');
    selectUnit(wu, 'kg');
    selectUnit(hu, 'cm');
    expect(wi.value).toBe('70');
    expect(hi.value).toBe('169.93'); // 5 ft 6.9 in – inches are rounded to 0.1 so the round trip drifts by < 0.1 cm
  });
  it('switches the height boxes, example values and help text with the unit', () => {
    const [wu, hu] = root.querySelectorAll('.unit-select');
    const [, hi] = root.querySelectorAll('input[name]');
    const tip = () => $('#height-label').parentElement.querySelector('.btn-info-tip').getAttribute('data-bs-title');
    expect(hi.hidden).toBe(false);
    expect(hi.placeholder).toBe('e.g. 170');
    expect($('input[name="feet"]').hidden).toBe(true);
    expect(tip()).toMatch(/centimetres, for example 170/);

    selectUnit(hu, 'ftin');
    expect(hi.hidden).toBe(true);
    expect($('input[name="feet"]').hidden).toBe(false);
    expect($('input[name="inches"]').hidden).toBe(false);
    expect($('input[name="feet"]').placeholder).toBe('e.g. 5');
    expect($('input[name="inches"]').placeholder).toBe('e.g. 7');
    expect($('#height-label').htmlFor).toBe($('input[name="feet"]').id);
    expect(tip()).toMatch(/5 ft 7 in/);
    expect($('#height-label').parentElement.querySelector('.btn-info-tip').getAttribute('aria-label')).toMatch(/5 ft 7 in/);

    selectUnit(hu, 'cm');
    expect(hi.hidden).toBe(false);
    expect(tip()).toMatch(/for example 170/);

    const weightInput = root.querySelector('input[name="weight"]');
    expect(weightInput.placeholder).toBe('e.g. 70');
    selectUnit(wu, 'lb');
    expect(weightInput.placeholder).toBe('e.g. 154');
  });
  it('calculates from feet and inches', () => {
    const [wu, hu] = root.querySelectorAll('.unit-select');
    root.querySelector('input[name="weight"]').value = '70';
    selectUnit(hu, 'ftin');
    $('input[name="feet"]').value = '5';
    $('input[name="inches"]').value = '7';
    submit();
    expect($('#bmi-value').textContent).toBe('24.17'); // 70 / (67 in = 1.7018 m)²
    $('input[name="inches"]').value = '';
    submit(); // blank inches count as 0 → 5 ft = 152.4 cm
    expect($('#bmi-value').textContent).toBe('30.14');
    expect(wu.value).toBe('kg');
  });
  it('validates feet and inches and highlights the right box', () => {
    const [, hu] = root.querySelectorAll('.unit-select');
    root.querySelector('input[name="weight"]').value = '70';
    selectUnit(hu, 'ftin');
    const feet = $('input[name="feet"]');
    const inches = $('input[name="inches"]');
    const message = () => $('.invalid-feedback.d-block, .is-invalid ~ .invalid-feedback')?.textContent ?? '';
    const cases = [
      ['', '7', feet, /enter your feet/i], ['abc', '7', feet, /feet must be a number/i], ['-1', '7', feet, /cannot be negative/i],
      ['5.5', '0', feet, /whole number/i], ['5', '12', inches, /less than|not including\) 12|up to/i], ['5', '-2', inches, /inches cannot be negative/i],
      ['5', 'x', inches, /inches must be a number/i], ['0', '0', feet, /greater than zero/i],
      ['0', '10', feet, /too low.*at least 1 ft 8 in/i], ['20', '0', feet, /too high.*at most 9 ft 0 in/i],
    ];
    for (const [f, i, target, pattern] of cases) {
      feet.value = f;
      inches.value = i;
      submit();
      expect(target.classList.contains('is-invalid'), `${f}/${i}`).toBe(true);
      expect(message(), `${f}/${i}`).toMatch(pattern);
      expect($('.result__empty')).not.toBeNull();
    }
  });
  it('keeps the BMI when units are switched after calculating', () => {
    fill('70', '170');
    submit();
    const [wu, hu] = root.querySelectorAll('.unit-select');
    selectUnit(wu, 'lb');
    selectUnit(hu, 'ftin');
    // 170 cm becomes 5 ft 6.9 in (rounded to 0.1 in), so the 2nd decimal may shift slightly
    expect(Number($('#bmi-value').textContent)).toBeCloseTo(24.22, 1);
  });
  it('Reset clears inputs, results, errors, units and the needle', () => {
    fill('70', '170');
    submit();
    selectUnit(root.querySelectorAll('.unit-select')[0], 'lb');
    selectUnit(root.querySelectorAll('.unit-select')[1], 'ftin');
    $('#bmi-reset').click();
    const [wi, hi] = root.querySelectorAll('input[name]');
    expect([wi.value, hi.value]).toEqual(['', '']);
    expect(root.querySelectorAll('.unit-select')[0].value).toBe('kg');
    expect(root.querySelectorAll('.unit-select')[1].value).toBe('cm');
    expect($('.result__empty')).not.toBeNull();
    expect($('.gauge__needle').style.transform).toBe('rotate(0deg)');
    expect(root.querySelector('.is-invalid')).toBeNull();
    expect($('input[name="feet"]').hidden).toBe(true); // back to centimetres
    expect(root.querySelector('input[name="weight"]').placeholder).toBe('e.g. 70');
  });
  it('updates the read-only reference table when units change', () => {
    const [tw, th] = root.querySelectorAll('.form-select-sm');
    expect(root.querySelector('#bmi-table-intro').textContent).toContain('66.9 in');
    expect(root.querySelectorAll('.ref-table tbody td')[1].textContent).toBe('Below 53.5');
    selectUnit(tw, 'lb');
    selectUnit(th, 'cm');
    expect(root.querySelector('#bmi-table-intro').textContent).toContain('170.0 cm');
    expect(root.querySelectorAll('.ref-table tbody td')[1].textContent).toBe('Below 117.9');
    expect(root.querySelector('.ref-table input, .ref-table select')).toBeNull();
  });
  it('cleans up on unmount', () => {
    unmount();
    expect(root.innerHTML).toBe('');
    unmount = mount(root); // afterEach unmounts again
  });
});
