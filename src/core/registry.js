/**
 * Central feature registry.
 *
 * Pure, framework-free and fully unit-tested. It is the single source of truth
 * for categories, tools, availability, routes, ordering and visibility. The
 * home page, navigation and router are all generated from it.
 *
 * Category shape: { id, name, description, icon, order?, visible? }
 * Tool shape:     { id, categoryId, name, description, icon, status,
 *                   route?, order?, visible?, comingSoonMessage?, load? }
 *   - `load` is a lazy loader `() => import('./feature.js')` and is REQUIRED
 *     for tools whose status is "available".
 */

export const STATUS = Object.freeze({
  AVAILABLE: 'available',
  COMING_SOON: 'coming-soon',
});

const byOrder = (a, b) => a.order - b.order || a.id.localeCompare(b.id);

function normalizeRoute(route, id) {
  const raw = route ?? `/${id}`;
  return raw.startsWith('/') ? raw : `/${raw}`;
}

function assertNonEmptyString(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Registry: ${label} must be a non-empty string.`);
  }
}

export function createRegistry({ categories = [], tools = [] } = {}) {
  const categoryMap = new Map();
  for (const raw of categories) {
    assertNonEmptyString(raw.id, 'category id');
    assertNonEmptyString(raw.name, `category "${raw.id}" name`);
    if (categoryMap.has(raw.id)) throw new Error(`Registry: duplicate category id "${raw.id}".`);
    categoryMap.set(raw.id, { order: 100, visible: true, description: '', icon: '', ...raw });
  }

  const toolMap = new Map();
  const routeMap = new Map();
  for (const raw of tools) {
    assertNonEmptyString(raw.id, 'tool id');
    assertNonEmptyString(raw.name, `tool "${raw.id}" name`);
    if (toolMap.has(raw.id)) throw new Error(`Registry: duplicate tool id "${raw.id}".`);
    if (!categoryMap.has(raw.categoryId)) {
      throw new Error(`Registry: tool "${raw.id}" references unknown category "${raw.categoryId}".`);
    }
    if (!Object.values(STATUS).includes(raw.status)) {
      throw new Error(`Registry: tool "${raw.id}" has invalid status "${raw.status}".`);
    }
    if (raw.status === STATUS.AVAILABLE && typeof raw.load !== 'function') {
      throw new Error(`Registry: available tool "${raw.id}" must provide a load() function.`);
    }
    const tool = {
      order: 100,
      visible: true,
      description: '',
      icon: '',
      ...raw,
      route: normalizeRoute(raw.route, raw.id),
    };
    if (routeMap.has(tool.route)) {
      throw new Error(`Registry: route "${tool.route}" is used by both "${routeMap.get(tool.route).id}" and "${tool.id}".`);
    }
    toolMap.set(tool.id, tool);
    routeMap.set(tool.route, tool);
  }

  const isNavigable = (tool) => Boolean(tool) && tool.status === STATUS.AVAILABLE && tool.visible;

  function getCategories({ includeHidden = false } = {}) {
    return [...categoryMap.values()].filter((c) => includeHidden || c.visible).sort(byOrder);
  }

  function getTools(categoryId, { includeHidden = false } = {}) {
    return [...toolMap.values()]
      .filter((tool) => (categoryId === undefined || tool.categoryId === categoryId) && (includeHidden || tool.visible))
      .sort(byOrder);
  }

  return {
    getCategories,
    getTools,
    getCategory: (id) => categoryMap.get(id),
    getTool: (id) => toolMap.get(id),
    getToolByRoute: (route) => routeMap.get(route),
    isNavigable,
    getNavigableTools: () => getTools().filter(isNavigable),
    getRoutes: () => getTools().filter(isNavigable).map((tool) => tool.route),
    /** Visible categories (that contain at least one visible tool) with their tools, in display order. */
    getCatalog() {
      return getCategories()
        .map((category) => ({ ...category, tools: getTools(category.id) }))
        .filter((category) => category.tools.length > 0);
    },
  };
}
