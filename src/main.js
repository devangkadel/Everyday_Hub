import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/js/dist/collapse';
import 'bootstrap/js/dist/dropdown';
import './shared/styles/theme.css';

import { registerMessages, setLocale, DEFAULT_LOCALE } from './core/i18n.js';
import en from './locales/en.js';
import { registry } from './registry/index.js';
import { createApp } from './core/app.js';

registerMessages('en', en);
setLocale(DEFAULT_LOCALE);

createApp({ root: document.getElementById('app'), registry }).start();
