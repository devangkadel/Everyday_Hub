import { escapeHtml, uid } from '../../shared/dom.js';
import { infoTip, updateInfoTip, initTooltips, disposeTooltips } from '../../shared/components/tooltips.js';
import { t, formatNumber } from '../../core/i18n.js';
import { calculateBmi, parseNumericInput, LIMITS } from './calculator.js';
import { convertWeight, kgToWeight, cmToHeight, cmToFeetInches, feetInchesToCm, FEET_INCHES } from './units.js';
import { listStandards, getStandard, getHealthyCategory, DEFAULT_STANDARD_ID } from './standards.js';
import { buildReferenceTable, bmiRangeLabel, REFERENCE_HEIGHT_CM, DEFAULT_TABLE_UNITS } from './referenceTable.js';
import { renderGauge, updateGauge } from './gauge.js';
import { fmt1 } from './format.js';
import './bmi.css';

const DEFAULT_UNITS = { weightUnit: 'kg', heightUnit: 'cm' };
const WEIGHT_OPTIONS = ['kg', 'lb'];
const HEIGHT_OPTIONS = ['cm', 'in']; // reference table
const FORM_HEIGHT_OPTIONS = ['cm', FEET_INCHES]; // input form: centimetres, or feet + inches

/** `short` shows compact symbols (kg, cm) for tight form fields; otherwise full names. */
const options = (ids, selected, short = false) =>
  ids.map((id) => `<option value="${id}"${id === selected ? ' selected' : ''}>${escapeHtml(t(short ? `bmi.units.${id}` : `bmi.units.${id}Name`))}</option>`).join('');

/** Clean number for putting back in an input after a unit conversion (max 2 dp, no trailing zeros). */
const toInputText = (value) => String(Number(value.toFixed(2)));

/** Lenient number read used only when converting units: blank → `blank`, "0" → 0, invalid → null. */
function readNumber(raw, blank = null) {
  if (String(raw ?? '').trim() === '') return blank;
  const parsed = parseNumericInput(raw);
  if (parsed.ok) return parsed.value;
  return parsed.code === 'zero' ? 0 : null;
}

export function mountBmiCalculator(container) {
  const ids = { weight: uid('weight'), height: uid('height'), feet: uid('feet'), inches: uid('inches'), wUnit: uid('wunit'), hUnit: uid('hunit'), standard: uid('std'), tw: uid('tw'), th: uid('th') };
  const standards = listStandards();
  let standardId = DEFAULT_STANDARD_ID;
  let lastResult = null;

  const standardPicker =
    standards.length > 1
      ? `<div class="mb-3">
           <label class="form-label" for="${ids.standard}">${t('bmi.form.standard')}</label>
           <select class="form-select" id="${ids.standard}">${standards.map((s) => `<option value="${s.id}">${escapeHtml(t(s.nameKey))}</option>`).join('')}</select>
         </div>`
      : '';

  container.innerHTML = `
    <div class="row g-4 bmi">
      <div class="col-12 col-lg-5">
        <section class="panel h-100" aria-labelledby="bmi-form-title">
          <h2 id="bmi-form-title" class="panel__title">${t('bmi.form.title')}</h2>
          <form id="bmi-form" novalidate>
            ${standardPicker}
            <div class="mb-3">
              <div class="d-flex align-items-center gap-2 mb-1">
                <label class="form-label mb-0" id="weight-label" for="${ids.weight}">${t('bmi.form.weight')}</label>${infoTip(t('bmi.form.weightTip'), t('bmi.form.help'))}
              </div>
              <div class="input-group has-validation">
                <input type="text" inputmode="decimal" autocomplete="off" class="form-control" id="${ids.weight}" name="weight"
                       placeholder="${t('bmi.form.weightPlaceholder')}" aria-describedby="${ids.weight}-error">
                <select class="form-select unit-select" id="${ids.wUnit}" aria-label="${t('bmi.form.weightUnit')}">${options(WEIGHT_OPTIONS, DEFAULT_UNITS.weightUnit, true)}</select>
                <div class="invalid-feedback" id="${ids.weight}-error" role="alert"></div>
              </div>
            </div>
            <div class="mb-4">
              <div class="d-flex align-items-center gap-2 mb-1">
                <label class="form-label mb-0" id="height-label" for="${ids.height}">${t('bmi.form.height')}</label>${infoTip(t('bmi.form.heightTip'), t('bmi.form.help'))}
              </div>
              <div class="input-group has-validation">
                <input type="text" inputmode="decimal" autocomplete="off" class="form-control" id="${ids.height}" name="height"
                       placeholder="${t('bmi.form.heightPlaceholder')}" aria-describedby="${ids.height}-error">
                <input type="text" inputmode="numeric" autocomplete="off" class="form-control" id="${ids.feet}" name="feet" hidden
                       placeholder="${t('bmi.form.feetPlaceholder')}" aria-label="${t('bmi.form.feet')}" aria-describedby="${ids.height}-error">
                <span class="input-group-text" hidden>${t('bmi.units.ft')}</span>
                <input type="text" inputmode="decimal" autocomplete="off" class="form-control" id="${ids.inches}" name="inches" hidden
                       placeholder="${t('bmi.form.inchesPlaceholder')}" aria-label="${t('bmi.form.inches')}" aria-describedby="${ids.height}-error">
                <span class="input-group-text" hidden>${t('bmi.units.in')}</span>
                <select class="form-select unit-select" id="${ids.hUnit}" aria-label="${t('bmi.form.heightUnit')}">${options(FORM_HEIGHT_OPTIONS, DEFAULT_UNITS.heightUnit, true)}</select>
                <div class="invalid-feedback" id="${ids.height}-error" role="alert"></div>
              </div>
            </div>
            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-primary btn-lg flex-grow-1">${t('bmi.form.calculate')}</button>
              <button type="button" class="btn btn-outline-secondary btn-lg" id="bmi-reset">${t('bmi.form.reset')}</button>
            </div>
          </form>
        </section>
      </div>

      <div class="col-12 col-lg-7">
        <section class="panel h-100" aria-labelledby="bmi-result-title">
          <h2 id="bmi-result-title" class="panel__title">${t('bmi.results.title')}</h2>
          <div class="gauge-wrap">${renderGauge(getStandard(standardId))}</div>
          <div id="bmi-result" aria-live="polite" class="result">
            <p class="result__empty">${t('bmi.results.empty')}</p>
          </div>
        </section>
      </div>

      <div class="col-12">
        <div class="disclaimer" role="note">
          <strong>${t('bmi.disclaimer.title')}:</strong> ${t('bmi.disclaimer.text')}
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <section class="panel h-100" aria-labelledby="bmi-formula-title">
          <h2 id="bmi-formula-title" class="panel__title">${t('bmi.formula.title')}</h2>
          <p>${t('bmi.formula.intro')}</p>
          <p class="formula">${t('bmi.formula.metric')}</p>
          <p class="formula formula--alt">${t('bmi.formula.imperial')}</p>
          <p class="mb-2">${t('bmi.formula.example')}</p>
          <p class="text-muted small mb-0">${t('bmi.formula.note')}</p>
        </section>
      </div>

      <div class="col-12 col-lg-7">
        <section class="panel h-100" aria-labelledby="bmi-table-title">
          <div class="d-flex align-items-center gap-2">
            <h2 id="bmi-table-title" class="panel__title mb-0">${t('bmi.table.title')}</h2>${infoTip(t('bmi.table.tip'), t('bmi.form.help'))}
          </div>
          <p id="bmi-table-intro" class="mt-2"></p>
          <div class="row g-2 mb-3">
            <div class="col-6">
              <label class="form-label small mb-1" for="${ids.tw}">${t('bmi.table.weightUnit')}</label>
              <select class="form-select form-select-sm" id="${ids.tw}">${options(WEIGHT_OPTIONS, DEFAULT_TABLE_UNITS.weightUnit)}</select>
            </div>
            <div class="col-6">
              <label class="form-label small mb-1" for="${ids.th}">${t('bmi.table.heightUnit')}</label>
              <select class="form-select form-select-sm" id="${ids.th}">${options(HEIGHT_OPTIONS, DEFAULT_TABLE_UNITS.heightUnit)}</select>
            </div>
          </div>
          <div class="table-responsive" id="bmi-table"></div>
          <p class="text-muted small mt-2 mb-0">${t('bmi.table.note')}</p>
        </section>
      </div>
    </div>`;

  const $ = (selector) => container.querySelector(selector);
  const form = $('#bmi-form');
  const weightInput = $(`#${ids.weight}`);
  const heightInput = $(`#${ids.height}`);
  const feetInput = $(`#${ids.feet}`);
  const inchesInput = $(`#${ids.inches}`);
  const heightInputs = [heightInput, feetInput, inchesInput];
  const ftinAddons = [...container.querySelectorAll('.input-group-text')];
  const heightLabel = $('#height-label');
  const heightTip = heightLabel.parentElement.querySelector('.btn-info-tip');
  const weightTip = $('#weight-label').parentElement.querySelector('.btn-info-tip');
  const weightUnit = $(`#${ids.wUnit}`);
  const heightUnit = $(`#${ids.hUnit}`);
  const resultBox = $('#bmi-result');
  const gaugeSvg = () => $('.gauge');

  // ---------- form helpers ----------
  const setInvalid = (input, invalid) => {
    input.classList.toggle('is-invalid', invalid);
    if (invalid) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  };

  /** "5 ft 7 in" style text for a height limit given in cm (whole inches). */
  const feetInchesText = (cm, round) => {
    const total = round(cm / 2.54);
    return `${Math.floor(total / 12)} ${t('bmi.units.ft')} ${total % 12} ${t('bmi.units.in')}`;
  };

  function showError(field, input, error) {
    const feedback = $(`#${input.id}-error`);
    setInvalid(input, Boolean(error));
    feedback.textContent = '';
    if (!error) return;
    const limits = LIMITS.weightKg;
    const unit = weightUnit.value;
    feedback.textContent = t(`bmi.errors.${error.code}`, {
      field: t('bmi.form.weight').toLowerCase(),
      min: `${formatNumber(Math.ceil(kgToWeight(limits.min, unit) * 10) / 10)} ${t(`bmi.units.${unit}`)}`,
      max: `${formatNumber(Math.floor(kgToWeight(limits.max, unit) * 10) / 10)} ${t(`bmi.units.${unit}`)}`,
    });
  }

  /** Height has up to three boxes (cm, or feet + inches) that share one message area. */
  function showHeightError(error) {
    const feedback = $(`#${ids.height}-error`);
    heightInputs.forEach((input) => setInvalid(input, false));
    feedback.textContent = '';
    if (!error) return;
    const target = error.field === 'inches' ? inchesInput : error.field === 'feet' ? feetInput : heightInput;
    setInvalid(target, true);
    const names = { inches: 'inches', feet: ['required', 'notNumber', 'negative'].includes(error.code) ? 'feet' : 'height' };
    const fieldName = t(`bmi.form.${names[error.field] ?? 'height'}`).toLowerCase();
    const { heightCm } = LIMITS;
    const ftin = isFeetInches();
    const unit = heightUnit.value;
    feedback.textContent = t(`bmi.errors.${error.code}`, {
      field: fieldName,
      min: ftin ? feetInchesText(heightCm.min, Math.ceil) : `${formatNumber(Math.ceil(cmToHeight(heightCm.min, unit) * 10) / 10)} ${t(`bmi.units.${unit}`)}`,
      max: ftin ? feetInchesText(heightCm.max, Math.floor) : `${formatNumber(Math.floor(cmToHeight(heightCm.max, unit) * 10) / 10)} ${t(`bmi.units.${unit}`)}`,
    });
  }

  function clearErrors() {
    showError('weight', weightInput, null);
    showHeightError(null);
  }

  const isFeetInches = () => heightUnit.value === FEET_INCHES;

  /** Show the right height boxes, example values and help text for the selected units. */
  function applyHeightMode() {
    const ftin = isFeetInches();
    heightInput.hidden = ftin;
    feetInput.hidden = !ftin;
    inchesInput.hidden = !ftin;
    ftinAddons.forEach((el) => (el.hidden = !ftin));
    heightLabel.htmlFor = ftin ? feetInput.id : heightInput.id;
    updateInfoTip(heightTip, t(ftin ? 'bmi.form.heightTipFtin' : 'bmi.form.heightTip'), t('bmi.form.help'));
  }

  function applyWeightMode() {
    const lb = weightUnit.value === 'lb';
    weightInput.placeholder = t(lb ? 'bmi.form.weightPlaceholderLb' : 'bmi.form.weightPlaceholder');
    updateInfoTip(weightTip, t(lb ? 'bmi.form.weightTipLb' : 'bmi.form.weightTip'), t('bmi.form.help'));
  }

  // ---------- results ----------
  function renderResult(result) {
    const wUnit = weightUnit.value;
    const healthy = getHealthyCategory(result.standard);
    const healthyWeight = result.healthyWeightKg;
    const lower = fmt1(kgToWeight(healthyWeight.min, wUnit));
    const upper = healthyWeight.max === null ? null : fmt1(kgToWeight(healthyWeight.max, wUnit));
    const weightRange = upper === null ? t('bmi.range.above', { value: lower }) : `${lower} – ${upper}`;

    resultBox.innerHTML = `
      <div class="result__main">
        <div>
          <div class="result__label">${t('bmi.results.bmi')} ${infoTip(t('bmi.results.bmiTip'), t('bmi.form.help'))}</div>
          <div class="result__value" id="bmi-value">${formatNumber(result.bmiRounded, { min: 2, max: 2 })}</div>
        </div>
        <span class="category-badge" style="--cat:${result.category.color}">${escapeHtml(t(result.category.labelKey))}</span>
      </div>
      <p class="result__interpretation">${escapeHtml(t(result.category.interpretationKey))}</p>
      <dl class="result__facts">
        <div><dt>${t('bmi.results.healthyRange')} ${infoTip(t('bmi.results.healthyRangeTip'), t('bmi.form.help'))}</dt><dd>${escapeHtml(bmiRangeLabel(healthy))}</dd></div>
        <div><dt>${t('bmi.results.healthyWeight')}</dt><dd>${weightRange} ${t(`bmi.units.${wUnit}`)}</dd></div>
        <div><dt>${t('bmi.results.standardUsed')}</dt><dd>${escapeHtml(t(result.standard.nameKey))}</dd></div>
      </dl>`;
    initTooltips(resultBox);
    updateGauge(gaugeSvg(), { bmi: result.bmi, standard: result.standard, category: result.category });
  }

  function clearResult() {
    disposeTooltips(resultBox);
    lastResult = null;
    resultBox.innerHTML = `<p class="result__empty">${t('bmi.results.empty')}</p>`;
    updateGauge(gaugeSvg(), {});
  }

  function readInput() {
    return {
      weight: weightInput.value,
      weightUnit: weightUnit.value,
      height: heightInput.value,
      heightUnit: heightUnit.value,
      heightFeet: feetInput.value,
      heightInches: inchesInput.value,
    };
  }

  function onSubmit(event) {
    event.preventDefault();
    const result = calculateBmi(readInput(), { standardId });
    showError('weight', weightInput, result.errors?.weight);
    showHeightError(result.errors?.height);
    if (!result.ok) {
      clearResult();
      const heightField = result.errors.height?.field === 'inches' ? inchesInput : isFeetInches() ? feetInput : heightInput;
      (result.errors.weight ? weightInput : heightField).focus();
      return;
    }
    lastResult = result;
    renderResult(result);
  }

  function onReset() {
    form.reset();
    weightUnit.value = DEFAULT_UNITS.weightUnit;
    heightUnit.value = DEFAULT_UNITS.heightUnit;
    weightUnit.dataset.unit = weightUnit.value;
    heightUnit.dataset.unit = heightUnit.value;
    applyWeightMode();
    applyHeightMode();
    clearErrors();
    clearResult();
    weightInput.focus();
  }

  /** Switching a unit converts the numbers already typed, so the physical quantity stays the same. */
  function onWeightUnit() {
    const previous = weightUnit.dataset.unit;
    const next = weightUnit.value;
    weightUnit.dataset.unit = next;
    const value = readNumber(weightInput.value);
    if (value !== null && value > 0 && previous !== next) weightInput.value = toInputText(convertWeight(value, previous, next));
    showError('weight', weightInput, null);
    applyWeightMode();
    if (lastResult) form.requestSubmit();
  }

  function onHeightUnit() {
    const previous = heightUnit.dataset.unit;
    const next = heightUnit.value;
    heightUnit.dataset.unit = next;
    if (previous === 'cm' && next === FEET_INCHES) {
      const cm = readNumber(heightInput.value);
      if (cm !== null && cm > 0) {
        const { feet, inches } = cmToFeetInches(cm);
        feetInput.value = String(feet);
        inchesInput.value = String(inches);
      } else {
        feetInput.value = '';
        inchesInput.value = '';
      }
    } else if (previous === FEET_INCHES && next === 'cm') {
      const feet = readNumber(feetInput.value);
      const inches = readNumber(inchesInput.value, 0);
      if (feet !== null && inches !== null && feet + inches > 0) heightInput.value = toInputText(feetInchesToCm(feet, inches));
      else heightInput.value = '';
    }
    showHeightError(null);
    applyHeightMode();
    if (lastResult) form.requestSubmit();
  }

  weightUnit.dataset.unit = weightUnit.value;
  heightUnit.dataset.unit = heightUnit.value;
  applyWeightMode();
  applyHeightMode();
  const onWeightInput = () => showError('weight', weightInput, null);
  const onHeightInput = () => showHeightError(null);

  form.addEventListener('submit', onSubmit);
  $('#bmi-reset').addEventListener('click', onReset);
  weightUnit.addEventListener('change', onWeightUnit);
  heightUnit.addEventListener('change', onHeightUnit);
  weightInput.addEventListener('input', onWeightInput);
  heightInputs.forEach((input) => input.addEventListener('input', onHeightInput));
  const standardSelect = $(`#${ids.standard}`);
  const onStandard = () => {
    standardId = standardSelect.value;
    $('.gauge-wrap').innerHTML = renderGauge(getStandard(standardId));
    form.requestSubmit();
  };
  standardSelect?.addEventListener('change', onStandard);

  // ---------- reference table (read-only) ----------
  const tableWeight = $(`#${ids.tw}`);
  const tableHeight = $(`#${ids.th}`);
  function renderTable() {
    const table = buildReferenceTable({ standardId, weightUnit: tableWeight.value, heightUnit: tableHeight.value });
    $('#bmi-table-intro').textContent = t('bmi.table.intro', { height: table.heightLabel });
    $('#bmi-table').innerHTML = `
      <table class="table ref-table align-middle">
        <caption class="visually-hidden">${escapeHtml(t('bmi.table.caption', { height: table.heightLabel }))}</caption>
        <thead><tr>
          <th scope="col">${t('bmi.table.category')}</th>
          <th scope="col">${t('bmi.table.bmi')}</th>
          <th scope="col">${t('bmi.table.weight', { unit: t(`bmi.units.${table.weightUnit}`) })}</th>
        </tr></thead>
        <tbody>${table.rows
          .map(
            (row) => `<tr>
              <th scope="row"><span class="dot" style="background:${row.color}" aria-hidden="true"></span>${escapeHtml(row.label)}</th>
              <td>${escapeHtml(row.bmiLabel)}</td>
              <td>${escapeHtml(row.weightLabel)}</td>
            </tr>`,
          )
          .join('')}</tbody>
      </table>`;
  }
  tableWeight.addEventListener('change', renderTable);
  tableHeight.addEventListener('change', renderTable);
  renderTable();

  return function unmount() {
    disposeTooltips(container);
    container.innerHTML = '';
  };
}

export { REFERENCE_HEIGHT_CM };
