import { registerMessages } from '../../core/i18n.js';
import { STATUS } from '../../core/registry.js';

registerMessages('en', {
  cards: {
    name: 'Card Dealer Game',
    description: 'Shuffle and deal cards for quick games with friends and family.',
    soon: 'The Card Dealer Game is coming soon: a virtual deck, shuffled and dealt for you.',
  },
});

/** Placeholder – no `load()` yet. */
export default {
  id: 'card-dealer',
  categoryId: 'games',
  name: 'cards.name',
  description: 'cards.description',
  icon: 'cards',
  status: STATUS.COMING_SOON,
  comingSoonMessage: 'cards.soon',
  route: '/card-dealer',
  order: 10,
};
