/**
 * THE tool registration list.
 *
 * To add a tool:
 *   1. Create src/features/<tool-id>/ with a manifest.js (metadata + lazy load()).
 *   2. Import the manifest below and add it to the array.
 * Nothing else (home page, navigation, router) needs to change.
 */
import bmiCalculator from '../features/bmi-calculator/manifest.js';
import loanCalculator from '../features/loan-calculator/manifest.js';
import cardDealer from '../features/card-dealer/manifest.js';

export const tools = [bmiCalculator, loanCalculator, cardDealer];
