import { escapeHtml } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../../core/i18n.js';
import { hrefFor } from '../../core/router.js';

/**
 * Reusable card for a registry tool.
 * - Available tools render as a real link (keyboard + screen-reader friendly).
 * - Coming Soon tools render as a non-navigable, focusable element with
 *   explanatory hover/focus content.
 */
export function renderToolCard(tool, { navigable }) {
  const name = escapeHtml(t(tool.name));
  const description = escapeHtml(t(tool.description));
  const body = `
    <span class="tool-card__icon" aria-hidden="true">${icon(tool.icon)}</span>
    <span class="tool-card__body">
      <span class="tool-card__title">${name}</span>
      <span class="tool-card__desc">${description}</span>
    </span>`;

  if (navigable) {
    return `
      <a class="tool-card tool-card--available" href="${hrefFor(tool.route)}" data-tool-id="${escapeHtml(tool.id)}">
        ${body}
        <span class="tool-card__footer">
          <span class="badge badge-status badge-status--available">${t('status.available')}</span>
          <span class="tool-card__cta">${t('home.open')} ${icon('arrowRight')}</span>
        </span>
      </a>`;
  }

  const tip = escapeHtml(t(tool.comingSoonMessage ?? 'status.comingSoonDefault'));
  return `
    <div class="tool-card tool-card--soon" tabindex="0" role="group" aria-disabled="true"
         aria-label="${name} – ${escapeHtml(t('status.comingSoon'))}"
         data-tool-id="${escapeHtml(tool.id)}" data-bs-toggle="tooltip" data-bs-title="${tip}">
      ${body}
      <span class="tool-card__footer">
        <span class="badge badge-status badge-status--soon">${icon('clock')} ${t('status.comingSoon')}</span>
      </span>
    </div>`;
}
