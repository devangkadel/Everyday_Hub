import { registerMessages, setLocale } from '../src/core/i18n.js';
import en from '../src/locales/en.js';

registerMessages('en', en);
setLocale('en');
window.scrollTo = () => {};
