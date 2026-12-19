import { escapeHtml } from '../shared/dom.js';
import { icon } from '../shared/icons.js';
import { renderToolCard } from '../shared/components/toolCard.js';
import { t } from '../core/i18n.js';

/** Home page – 100% generated from the registry catalog. */
export function renderHome(registry) {
  const sections = registry
    .getCatalog()
    .map((category) => {
      const cards = category.tools
        .map((tool) => renderToolCard(tool, { navigable: registry.isNavigable(tool) }))
        .join('');
      const headingId = `cat-${escapeHtml(category.id)}`;
      return `
        <section class="category" aria-labelledby="${headingId}">
          <div class="category__head">
            <span class="category__icon" aria-hidden="true">${icon(category.icon)}</span>
            <div>
              <h2 id="${headingId}" class="category__title">${escapeHtml(t(category.name))}</h2>
              <p class="category__desc">${escapeHtml(t(category.description))}</p>
            </div>
          </div>
          <div class="tool-stack">${cards}</div>
        </section>`;
    })
    .join('');

  return `
    <section class="hero" aria-labelledby="hero-title">
      <p class="hero__eyebrow">${escapeHtml(t('app.name'))}</p>
      <h1 id="hero-title" class="hero__title" tabindex="-1">${escapeHtml(t('app.tagline'))}</h1>
      <h2 class="hero__welcome">${escapeHtml(t('home.welcomeTitle'))}</h2>
      <p class="hero__text">${escapeHtml(t('home.welcome'))}</p>
    </section>
    <div class="category-grid">${sections}</div>`;
}
