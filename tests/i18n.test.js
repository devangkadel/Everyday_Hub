import { describe, it, expect, afterEach } from 'vitest';
import { registerMessages, setLocale, t, formatNumber, getLocale } from '../src/core/i18n.js';

afterEach(() => setLocale('en'));

describe('i18n', () => {
  it('translates nested keys with interpolation', () => {
    registerMessages('en', { demo: { hello: 'Hello {name}!' } });
    expect(t('demo.hello', { name: 'World' })).toBe('Hello World!');
  });
  it('falls back to the default locale, then to the key', () => {
    registerMessages('en', { demo: { only: 'English only' } });
    registerMessages('xx', { demo: { other: 'Autre' } });
    setLocale('xx');
    expect(getLocale()).toBe('xx');
    expect(t('demo.only')).toBe('English only');
    expect(t('demo.other')).toBe('Autre');
    expect(t('totally.missing')).toBe('totally.missing');
  });
  it('leaves unknown placeholders intact', () => {
    registerMessages('en', { demo: { p: 'A {x} B {y}' } });
    expect(t('demo.p', { x: 1 })).toBe('A 1 B {y}');
  });
  it('formats numbers for the active locale', () => {
    expect(formatNumber(1234.5, { min: 2, max: 2 })).toBe('1,234.50');
    setLocale('de');
    expect(formatNumber(1234.5, { min: 2, max: 2 })).toBe('1.234,50');
  });
});
