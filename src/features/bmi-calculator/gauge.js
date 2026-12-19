import { escapeHtml } from '../../shared/dom.js';
import { t, formatNumber } from '../../core/i18n.js';

const CX = 100;
const CY = 100;
const R = 78; // arc centre-line radius
const STROKE = 22;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Fraction (0..1) along the semicircle for a BMI value (clamped to the gauge scale). */
export function bmiToFraction(bmi, { min, max }) {
  return (clamp(bmi, min, max) - min) / (max - min);
}

/** Needle rotation in degrees: 0 = far left (scale minimum), 90 = straight up, 180 = far right. */
export const bmiToAngle = (bmi, scale) => bmiToFraction(bmi, scale) * 180;

function point(fraction, radius = R) {
  const theta = Math.PI * (1 - fraction); // PI (left) → 0 (right)
  return [CX + radius * Math.cos(theta), CY - radius * Math.sin(theta)];
}

const fmt = (n) => n.toFixed(2);

function arcPath(f1, f2) {
  const [x1, y1] = point(f1);
  const [x2, y2] = point(f2);
  return `M ${fmt(x1)} ${fmt(y1)} A ${R} ${R} 0 0 1 ${fmt(x2)} ${fmt(y2)}`;
}

/** Build the gauge SVG for a classification standard: one colour-coded arc per category. */
export function renderGauge(standard) {
  const scale = standard.gauge;
  const lastIndex = standard.categories.length - 1;
  const segments = standard.categories
    .map((category, index) => {
      const from = index === 0 ? scale.min : category.min;
      const to = index === lastIndex ? scale.max : category.max;
      const label = t(category.labelKey);
      return `<path class="gauge__segment" data-category="${escapeHtml(category.id)}" d="${arcPath(bmiToFraction(from, scale), bmiToFraction(to, scale))}"
                stroke="${category.color}" stroke-width="${STROKE}" fill="none"><title>${escapeHtml(label)}</title></path>`;
    })
    .join('');

  const ticks = standard.categories
    .slice(1)
    .map((category) => {
      const [x, y] = point(bmiToFraction(category.min, scale), R + STROKE / 2 + 9);
      return `<text class="gauge__tick" x="${fmt(x)}" y="${fmt(y)}" text-anchor="middle" dominant-baseline="middle">${formatNumber(category.min)}</text>`;
    })
    .join('');

  return `
    <svg class="gauge" viewBox="-14 -6 228 122" role="img" aria-label="${escapeHtml(t('bmi.gauge.empty'))}" data-min="${scale.min}" data-max="${scale.max}">
      ${segments}
      ${ticks}
      <g class="gauge__needle" style="transform: rotate(0deg)">
        <polygon points="${CX - R + 6},${CY} ${CX},${CY - 4.5} ${CX},${CY + 4.5}" />
      </g>
      <circle class="gauge__hub" cx="${CX}" cy="${CY}" r="7" />
    </svg>`;
}

/** Move the needle and update the accessible description. Call with no `bmi` to reset. */
export function updateGauge(svg, { bmi, standard, category } = {}) {
  const needle = svg.querySelector('.gauge__needle');
  const hasValue = bmi != null && category != null;
  needle.style.transform = `rotate(${hasValue ? bmiToAngle(bmi, standard.gauge) : 0}deg)`;
  svg.classList.toggle('gauge--active', hasValue);
  svg.querySelectorAll('.gauge__segment').forEach((segment) => {
    segment.classList.toggle('is-active', hasValue && segment.dataset.category === category.id);
  });
  svg.setAttribute(
    'aria-label',
    hasValue
      ? t('bmi.gauge.value', { bmi: formatNumber(bmi, { min: 2, max: 2 }), category: t(category.labelKey) })
      : t('bmi.gauge.empty'),
  );
}
