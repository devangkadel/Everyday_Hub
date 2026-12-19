import { registerMessages } from '../../core/i18n.js';
import { STATUS } from '../../core/registry.js';
import en from './locales/en.js';

registerMessages('en', { bmi: en });

/** Registry metadata. The heavy UI/logic code is only fetched when the route is opened. */
export default {
  id: 'bmi-calculator',
  categoryId: 'health',
  name: 'bmi.name',
  description: 'bmi.description',
  icon: 'scale',
  status: STATUS.AVAILABLE,
  route: '/bmi-calculator',
  order: 10,
  load: () => import('./index.js'),
};
