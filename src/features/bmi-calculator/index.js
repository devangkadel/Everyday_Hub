import { mountBmiCalculator } from './ui.js';

/** Feature contract: the app shell calls mount(container, ctx) and keeps the returned cleanup function. */
export function mount(container) {
  return mountBmiCalculator(container);
}
