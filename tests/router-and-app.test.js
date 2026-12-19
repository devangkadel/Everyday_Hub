import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import './setup.js';
import { parsePath, resolveRoute, hrefFor, createRouter, ROUTE_TYPE } from '../src/core/router.js';
import { createRegistry, STATUS } from '../src/core/registry.js';
import { registry } from '../src/registry/index.js';
import { createApp } from '../src/core/app.js';

describe('router', () => {
  it.each([['', '/'], ['#', '/'], ['#/', '/'], ['#/bmi-calculator', '/bmi-calculator'], ['#/bmi-calculator/', '/bmi-calculator'], ['#bmi-calculator', '/bmi-calculator'], ['#/x?y=1', '/x']])('parsePath(%j) → %s', (hash, path) => {
    expect(parsePath(hash)).toBe(path);
  });
  it('builds hash hrefs', () => expect(hrefFor('/a')).toBe('#/a'));
  it('resolves home, available, coming-soon and unknown routes', () => {
    expect(resolveRoute('/', registry).type).toBe(ROUTE_TYPE.HOME);
    expect(resolveRoute('/bmi-calculator', registry)).toMatchObject({ type: ROUTE_TYPE.TOOL, tool: { id: 'bmi-calculator' } });
    expect(resolveRoute('/loan-calculator', registry).type).toBe(ROUTE_TYPE.COMING_SOON);
    expect(resolveRoute('/card-dealer', registry).type).toBe(ROUTE_TYPE.COMING_SOON);
    expect(resolveRoute('/does-not-exist', registry).type).toBe(ROUTE_TYPE.NOT_FOUND);
  });
  it('treats hidden tools as not found', () => {
    const r = createRegistry({ categories: [{ id: 'a', name: 'a' }], tools: [{ id: 't', categoryId: 'a', name: 't', status: STATUS.AVAILABLE, load: () => {}, visible: false }] });
    expect(resolveRoute('/t', r).type).toBe(ROUTE_TYPE.NOT_FOUND);
  });
  it('notifies on hashchange and navigate() updates the hash', () => {
    const calls = [];
    window.location.hash = '#/bmi-calculator';
    const router = createRouter({ registry, onRoute: (r) => calls.push(r.type) });
    router.start();
    router.navigate('/');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    router.stop();
    expect(window.location.hash).toBe('#/');
    expect(calls[0]).toBe(ROUTE_TYPE.TOOL);
    expect(calls.at(-1)).toBe(ROUTE_TYPE.HOME);
  });
});

describe('app shell – home page generated from the registry', () => {
  let app;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    window.location.hash = '#/';
    app = createApp({ root: document.getElementById('app'), registry });
    app.start();
  });
  afterEach(() => app.stop());

  it('shows branding, tagline and welcome message', () => {
    expect(document.querySelector('.navbar-brand').textContent).toContain('Everyday Hub');
    expect(document.querySelector('h1').textContent).toBe('Smart tools for everyday decisions.');
    expect(document.querySelector('.hero__text').textContent).toMatch(/free tools|simple, private and free/i);
    expect(document.title).toContain('Everyday Hub');
  });
  it('renders a section per category with a card per tool', () => {
    expect([...document.querySelectorAll('.category__title')].map((e) => e.textContent)).toEqual(['Health & Wellness', 'Money & Finance', 'Games & Fun']);
    expect([...document.querySelectorAll('.tool-card')].map((e) => e.dataset.toolId)).toEqual(['bmi-calculator', 'loan-calculator', 'card-dealer']);
  });
  it('lays categories out side by side in one grid, with each category’s tools stacked inside it', () => {
    const grid = document.querySelector('.category-grid');
    expect(grid).not.toBeNull();
    expect([...grid.children].map((el) => el.classList.contains('category'))).toEqual([true, true, true]);
    expect(grid.querySelectorAll('.category .tool-stack .tool-card')).toHaveLength(3);
  });
  it('makes the BMI card a real link and marks it Available', () => {
    const card = document.querySelector('[data-tool-id="bmi-calculator"]');
    expect(card.tagName).toBe('A');
    expect(card.getAttribute('href')).toBe('#/bmi-calculator');
    expect(card.textContent).toContain('Available');
  });
  it('keeps Coming Soon cards non-navigable but informative', () => {
    for (const id of ['loan-calculator', 'card-dealer']) {
      const card = document.querySelector(`[data-tool-id="${id}"]`);
      expect(card.tagName).not.toBe('A');
      expect(card.hasAttribute('href')).toBe(false);
      expect(card.getAttribute('aria-disabled')).toBe('true');
      expect(card.getAttribute('data-bs-title')).toMatch(/coming soon/i);
      expect(card.textContent).toContain('Coming Soon');
      expect(card.getAttribute('tabindex')).toBe('0');
    }
  });
  it('lists only available tools as links in the navigation menu', () => {
    const links = [...document.querySelectorAll('.dropdown-menu a.dropdown-item')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['#/bmi-calculator']);
    expect(document.querySelectorAll('.dropdown-menu .dropdown-item.disabled')).toHaveLength(2);
  });
  it('shows a Coming Soon page when a non-available route is typed directly', () => {
    window.location.hash = '#/loan-calculator';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(document.querySelector('#view h1').textContent).toBe('Coming soon');
    expect(document.querySelector('#feature-root')).toBeNull();
  });
  it('shows a not-found page for unknown routes', () => {
    window.location.hash = '#/nope';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(document.querySelector('#view h1').textContent).toBe('Page not found');
  });
  it('lazy-loads and mounts the BMI feature on its route, and unmounts on leaving', async () => {
    window.location.hash = '#/bmi-calculator';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await vi.waitFor(() => expect(document.querySelector('#bmi-form')).not.toBeNull());
    expect(document.querySelector('.breadcrumb').textContent).toContain('BMI Calculator');
    expect(document.querySelector('[data-nav-route="/bmi-calculator"]').getAttribute('aria-current')).toBe('page');
    window.location.hash = '#/';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(document.querySelector('#bmi-form')).toBeNull();
  });
});

describe('extensibility – a brand new tool appears on the home page without touching core code', () => {
  it('renders new categories/tools registered purely via configuration', () => {
    const r = createRegistry({
      categories: [{ id: 'learn', name: 'Learning', order: 1 }],
      tools: [{ id: 'flashcards', categoryId: 'learn', name: 'Flashcards', description: 'Study', status: STATUS.AVAILABLE, load: () => Promise.resolve({ mount: () => {} }) }],
    });
    document.body.innerHTML = '<div id="app"></div>';
    window.location.hash = '#/';
    const app = createApp({ root: document.getElementById('app'), registry: r });
    app.start();
    expect(document.querySelector('.category__title').textContent).toBe('Learning');
    expect(document.querySelector('[data-tool-id="flashcards"]').getAttribute('href')).toBe('#/flashcards');
    app.stop();
  });
});
