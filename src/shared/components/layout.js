import { escapeHtml } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../../core/i18n.js';
import { hrefFor } from '../../core/router.js';

/** Reusable site header (navigation is generated from the registry). */
export function renderHeader(registry) {
  const groups = registry
    .getCatalog()
    .map((category) => {
      const items = category.tools
        .map((tool) =>
          registry.isNavigable(tool)
            ? `<li><a class="dropdown-item" href="${hrefFor(tool.route)}" data-nav-route="${escapeHtml(tool.route)}">${escapeHtml(t(tool.name))}</a></li>`
            : `<li><span class="dropdown-item disabled" aria-disabled="true">${escapeHtml(t(tool.name))} <span class="badge badge-status badge-status--soon ms-1">${t('status.comingSoon')}</span></span></li>`,
        )
        .join('');
      return `<li><h6 class="dropdown-header">${escapeHtml(t(category.name))}</h6></li>${items}`;
    })
    .join('<li><hr class="dropdown-divider"></li>');

  return `
    <nav class="navbar navbar-expand-md app-navbar" aria-label="Main">
      <div class="container">
        <a class="navbar-brand" href="#/">
          <span class="brand-mark" aria-hidden="true">${icon('grid')}</span>
          <span>${escapeHtml(t('app.name'))}</span>
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav"
                aria-controls="mainNav" aria-expanded="false" aria-label="${t('nav.toggle')}">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="mainNav">
          <ul class="navbar-nav ms-auto align-items-md-center">
            <li class="nav-item"><a class="nav-link" href="#/" data-nav-route="/">${t('nav.home')}</a></li>
            <li class="nav-item dropdown">
              <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">${t('nav.tools')}</a>
              <ul class="dropdown-menu dropdown-menu-end">${groups}</ul>
            </li>
          </ul>
        </div>
      </div>
    </nav>`;
}

export function renderFooter() {
  return `<footer class="app-footer"><div class="container">${escapeHtml(t('app.footer'))}</div></footer>`;
}
