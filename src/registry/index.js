import { createRegistry } from '../core/registry.js';
import { categories } from './categories.js';
import { tools } from './tools.js';

/** The application's registry instance. */
export const registry = createRegistry({ categories, tools });
