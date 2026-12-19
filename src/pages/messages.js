import { escapeHtml } from '../shared/dom.js';
import { icon } from '../shared/icons.js';
import { t } from '../core/i18n.js';

export function renderNotFound() {
  return `
    <section class="message-page">
      <h1 tabindex="-1">${t('notFound.title')}</h1>
      <p>${t('notFound.text')}</p>
      <a class="btn btn-primary" href="#/">${t('notFound.back')}</a>
    </section>`;
}

export function renderComingSoon(tool) {
  const name = escapeHtml(t(tool.name));
  return `
    <section class="message-page">
      <span class="message-page__icon" aria-hidden="true">${icon('clock')}</span>
      <h1 tabindex="-1">${t('soon.title')}</h1>
      <p>${escapeHtml(t('soon.text', { name: t(tool.name) }))}</p>
      <p class="text-muted">${escapeHtml(t(tool.comingSoonMessage ?? 'status.comingSoonDefault'))}</p>
      <a class="btn btn-primary" href="#/" aria-label="${t('notFound.back')} (${name})">${t('notFound.back')}</a>
    </section>`;
}

export function renderToolShell(registry, tool) {
  const category = registry.getCategory(tool.categoryId);
  return `
    <nav aria-label="${t('nav.breadcrumb')}" class="crumbs">
      <ol class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/">${t('nav.home')}</a></li>
        <li class="breadcrumb-item">${escapeHtml(t(category.name))}</li>
        <li class="breadcrumb-item active" aria-current="page">${escapeHtml(t(tool.name))}</li>
      </ol>
    </nav>
    <div class="tool-header">
      <span class="tool-header__icon" aria-hidden="true">${icon(tool.icon)}</span>
      <div>
        <h1 class="tool-header__title" tabindex="-1">${escapeHtml(t(tool.name))}</h1>
        <p class="tool-header__desc">${escapeHtml(t(tool.description))}</p>
      </div>
    </div>
    <div id="feature-root" aria-busy="true">
      <div class="feature-loading" role="status">${t('app.loading')}</div>
    </div>`;
}
