import Tooltip from 'bootstrap/js/dist/tooltip';

/** Initialise Bootstrap tooltips for every `[data-bs-toggle="tooltip"]` inside `root`. */
export function initTooltips(root) {
  root.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => {
    Tooltip.getOrCreateInstance(el, { container: 'body', trigger: 'hover focus' });
  });
}

/** Dispose tooltips inside `root` (call before replacing its content, or popups get orphaned). */
export function disposeTooltips(root) {
  root.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => Tooltip.getInstance(el)?.dispose());
}

/** HTML for a small accessible "i" help button with a tooltip. */
export function infoTip(text, label = 'More information') {
  const safe = String(text).replace(/"/g, '&quot;');
  return `<button type="button" class="btn-info-tip" data-bs-toggle="tooltip" data-bs-title="${safe}" aria-label="${label}: ${safe}">i</button>`;
}

/** Change the text of an existing info button (and its live tooltip) – e.g. when a unit selection changes. */
export function updateInfoTip(button, text, label = 'More information') {
  button.setAttribute('data-bs-title', text);
  button.setAttribute('aria-label', `${label}: ${text}`);
  Tooltip.getInstance(button)?.setContent({ '.tooltip-inner': text });
}
