import { registerMessages } from '../../core/i18n.js';
import { STATUS } from '../../core/registry.js';

registerMessages('en', {
  loan: {
    name: 'Loan Calculator',
    description: 'Estimate repayments, total interest and payoff time for any loan, in any currency.',
    soon: 'The Loan Calculator is coming soon: compare repayment schedules and see the real cost of borrowing.',
  },
});

/** Placeholder – no `load()` yet. Add one (and set status to AVAILABLE) when the module is built. */
export default {
  id: 'loan-calculator',
  categoryId: 'finance',
  name: 'loan.name',
  description: 'loan.description',
  icon: 'coins',
  status: STATUS.COMING_SOON,
  comingSoonMessage: 'loan.soon',
  route: '/loan-calculator',
  order: 10,
};
