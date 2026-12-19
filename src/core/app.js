import { createRouter, ROUTE_TYPE } from './router.js';
import { t } from './i18n.js';
import { renderHeader, renderFooter } from '../shared/components/layout.js';
import { initTooltips, disposeTooltips } from '../shared/components/tooltips.js';
import { renderHome } from '../pages/home.js';
import { renderNotFound, renderComingSoon, renderToolShell } from '../pages/messages.js';

/**
 * Application shell: renders the chrome once, then swaps the <main> content on
 * every route change. It knows nothing about individual tools – tools are
 * located through the registry and mounted through the feature contract:
 *
 *   export function mount(container, ctx) { ...; return () => cleanup(); }
 */
export function createApp({ root, registry, win = window }) {
  root.innerHTML = `
    <a class="skip-link" href="#main">${t('app.skip')}</a>
    <header>${renderHeader(registry)}</header>
    <main id="main" class="app-main" tabindex="-1"><div class="container"><div id="view"></div></div></main>
    ${renderFooter()}`;

  const main = root.querySelector('#main');
  const view = root.querySelector('#view');
  let cleanup = null;
  let navToken = 0;

  function teardown() {
    if (cleanup) {
      try {
        cleanup();
      } catch (error) {
        console.error('Feature cleanup failed', error);
      }
      cleanup = null;
    }
    disposeTooltips(document.body);
    disposeTooltips(view);
  }

  function markActive(route) {
    root.querySelectorAll('[data-nav-route]').forEach((link) => {
      const active = link.dataset.navRoute === route;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  async function mountTool(tool, token) {
    const featureRoot = view.querySelector('#feature-root');
    try {
      const module = await tool.load();
      if (token !== navToken) return; // user navigated away while loading
      featureRoot.removeAttribute('aria-busy');
      featureRoot.innerHTML = '';
      cleanup = module.mount(featureRoot, { tool, registry, t }) ?? null;
      initTooltips(featureRoot);
    } catch (error) {
      console.error(`Failed to load tool "${tool.id}"`, error);
      if (token === navToken) {
        featureRoot.removeAttribute('aria-busy');
        featureRoot.innerHTML = `<div class="alert alert-danger" role="alert">${t('app.loadError')}</div>`;
      }
    }
  }

  function onRoute(route) {
    const token = ++navToken;
    teardown();
    let title = t('app.name');

    switch (route.type) {
      case ROUTE_TYPE.HOME:
        view.innerHTML = renderHome(registry);
        title = `${t('app.name')} – ${t('app.tagline')}`;
        break;
      case ROUTE_TYPE.TOOL:
        view.innerHTML = renderToolShell(registry, route.tool);
        title = `${t(route.tool.name)} – ${t('app.name')}`;
        mountTool(route.tool, token);
        break;
      case ROUTE_TYPE.COMING_SOON:
        view.innerHTML = renderComingSoon(route.tool);
        title = `${t('soon.title')} – ${t('app.name')}`;
        break;
      default:
        view.innerHTML = renderNotFound();
        title = `${t('notFound.title')} – ${t('app.name')}`;
    }

    initTooltips(view);
    markActive(route.type === ROUTE_TYPE.HOME ? '/' : route.path);
    win.document.title = title;
    win.scrollTo?.(0, 0);
    // Move focus to the page heading for keyboard / screen-reader users.
    view.querySelector('h1')?.focus({ preventScroll: true });
  }

  const router = createRouter({ registry, onRoute, win });
  return { router, start: () => router.start(), stop: () => router.stop(), main };
}
