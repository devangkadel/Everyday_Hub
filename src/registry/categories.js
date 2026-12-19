/**
 * Category definitions. To add a new category, append one object here
 * (and, if you want it translated, add its text to src/locales/en.js).
 *
 * `name` / `description` may be plain text or i18n keys.
 */
export const categories = [
  {
    id: 'health',
    name: 'categories.health.name',
    description: 'categories.health.description',
    icon: 'heart',
    order: 10,
  },
  {
    id: 'finance',
    name: 'categories.finance.name',
    description: 'categories.finance.description',
    icon: 'coins',
    order: 20,
  },
  {
    id: 'games',
    name: 'categories.games.name',
    description: 'categories.games.description',
    icon: 'dice',
    order: 30,
  },
];
