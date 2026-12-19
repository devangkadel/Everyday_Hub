/**
 * Hash-based router.
 *
 * Hash routing (`#/bmi-calculator`) is deliberate: GitHub Pages has no SPA
 * fallback, so history-API routes would 404 on refresh. Routes are never
 * hard-coded – they are resolved against the feature registry.
 */

export const ROUTE_TYPE = Object.freeze({
  HOME: 'home',
  TOOL: 'tool',
  COMING_SOON: 'coming-soon',
  NOT_FOUND: 'not-found',
});

export function parsePath(hash = '') {
  let path = hash.replace(/^#/, '').split('?')[0].trim();
  if (!path.startsWith('/')) path = `/${path}`;
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return path || '/';
}

export const hrefFor = (route) => `#${route}`;

export function resolveRoute(path, registry) {
  if (path === '/') return { type: ROUTE_TYPE.HOME, path };
  const tool = registry.getToolByRoute(path);
  if (!tool || !tool.visible) return { type: ROUTE_TYPE.NOT_FOUND, path };
  if (!registry.isNavigable(tool)) return { type: ROUTE_TYPE.COMING_SOON, path, tool };
  return { type: ROUTE_TYPE.TOOL, path, tool };
}

export function createRouter({ registry, onRoute, win = window }) {
  const handle = () => onRoute(resolveRoute(parsePath(win.location.hash), registry));
  return {
    start() {
      win.addEventListener('hashchange', handle);
      handle();
    },
    stop() {
      win.removeEventListener('hashchange', handle);
    },
    navigate(route) {
      win.location.hash = hrefFor(route);
    },
  };
}
