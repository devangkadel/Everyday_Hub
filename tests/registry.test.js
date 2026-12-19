import { describe, it, expect } from 'vitest';
import './setup.js';
import { createRegistry, STATUS } from '../src/core/registry.js';
import { registry } from '../src/registry/index.js';

const cat = (id, extra = {}) => ({ id, name: id, ...extra });
const tool = (id, categoryId, extra = {}) => ({ id, categoryId, name: id, status: STATUS.COMING_SOON, ...extra });
const load = () => Promise.resolve({});

describe('createRegistry', () => {
  it('sorts categories and tools by order, then id', () => {
    const r = createRegistry({
      categories: [cat('b', { order: 2 }), cat('a', { order: 1 })],
      tools: [tool('z', 'a', { order: 5 }), tool('y', 'a', { order: 5 }), tool('x', 'a', { order: 1 })],
    });
    expect(r.getCategories().map((c) => c.id)).toEqual(['a', 'b']);
    expect(r.getTools('a').map((t) => t.id)).toEqual(['x', 'y', 'z']);
  });
  it('hides invisible categories and tools from the catalog but can include them', () => {
    const r = createRegistry({
      categories: [cat('a'), cat('hidden', { visible: false }), cat('empty')],
      tools: [tool('t1', 'a'), tool('t2', 'a', { visible: false }), tool('t3', 'hidden')],
    });
    expect(r.getCatalog().map((c) => c.id)).toEqual(['a']); // 'empty' has no tools
    expect(r.getCatalog()[0].tools.map((t) => t.id)).toEqual(['t1']);
    expect(r.getCategories({ includeHidden: true })).toHaveLength(3);
    expect(r.getTools('a', { includeHidden: true })).toHaveLength(2);
  });
  it('derives and normalises routes', () => {
    const r = createRegistry({ categories: [cat('a')], tools: [tool('one', 'a'), tool('two', 'a', { route: 'custom' })] });
    expect(r.getTool('one').route).toBe('/one');
    expect(r.getTool('two').route).toBe('/custom');
    expect(r.getToolByRoute('/custom').id).toBe('two');
    expect(r.getToolByRoute('/nope')).toBeUndefined();
  });
  it('only treats available + visible tools as navigable', () => {
    const r = createRegistry({
      categories: [cat('a')],
      tools: [tool('on', 'a', { status: STATUS.AVAILABLE, load }), tool('soon', 'a'), tool('off', 'a', { status: STATUS.AVAILABLE, load, visible: false })],
    });
    expect(r.getNavigableTools().map((t) => t.id)).toEqual(['on']);
    expect(r.getRoutes()).toEqual(['/on']);
    expect(r.isNavigable(r.getTool('soon'))).toBe(false);
    expect(r.isNavigable(undefined)).toBe(false);
  });
  it('supports unlimited new categories and tools without touching existing ones', () => {
    const categories = Array.from({ length: 25 }, (_, i) => cat(`c${i}`, { order: i }));
    const tools = categories.flatMap((c) => [tool(`${c.id}-a`, c.id, { status: STATUS.AVAILABLE, load }), tool(`${c.id}-b`, c.id)]);
    const r = createRegistry({ categories, tools });
    expect(r.getCatalog()).toHaveLength(25);
    expect(r.getNavigableTools()).toHaveLength(25);
  });
  it.each([
    ['duplicate category', { categories: [cat('a'), cat('a')] }, /duplicate category/],
    ['duplicate tool', { categories: [cat('a')], tools: [tool('t', 'a'), tool('t', 'a')] }, /duplicate tool/],
    ['unknown category', { categories: [cat('a')], tools: [tool('t', 'zzz')] }, /unknown category/],
    ['invalid status', { categories: [cat('a')], tools: [tool('t', 'a', { status: 'beta' })] }, /invalid status/],
    ['available without load', { categories: [cat('a')], tools: [tool('t', 'a', { status: STATUS.AVAILABLE })] }, /load\(\)/],
    ['route collision', { categories: [cat('a')], tools: [tool('t', 'a', { route: '/x' }), tool('u', 'a', { route: 'x' })] }, /route/],
    ['empty id', { categories: [cat('')] }, /non-empty/],
  ])('rejects %s', (_label, config, pattern) => {
    expect(() => createRegistry(config)).toThrow(pattern);
  });
});

describe('application registry (real configuration)', () => {
  it('registers the three launch tools', () => {
    expect(registry.getTools().map((t) => t.id).sort()).toEqual(['bmi-calculator', 'card-dealer', 'loan-calculator']);
  });
  it('has BMI available and the others Coming Soon', () => {
    expect(registry.getTool('bmi-calculator').status).toBe(STATUS.AVAILABLE);
    expect(registry.getTool('loan-calculator').status).toBe(STATUS.COMING_SOON);
    expect(registry.getTool('card-dealer').status).toBe(STATUS.COMING_SOON);
  });
  it('groups tools into Health, Finance and Games categories', () => {
    expect(registry.getCatalog().map((c) => [c.id, c.tools.map((t) => t.id)])).toEqual([
      ['health', ['bmi-calculator']],
      ['finance', ['loan-calculator']],
      ['games', ['card-dealer']],
    ]);
  });
  it('only exposes BMI as a navigable route', () => {
    expect(registry.getRoutes()).toEqual(['/bmi-calculator']);
  });
  it('lazy-loads the BMI module with the feature contract', async () => {
    const module = await registry.getTool('bmi-calculator').load();
    expect(typeof module.mount).toBe('function');
  });
});
