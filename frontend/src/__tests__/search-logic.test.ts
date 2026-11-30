import { api } from '@/api';
import {
  activeFilterTags,
  fetchSearchPage,
  groupResults,
  hasCriteria,
  lotExpiryState,
  mergePages,
  normalizeQuery,
  removeFilterValue,
  toggleValue,
  type SearchItem,
  type SearchPage,
} from '@/features/search/search';
import { EMPTY_FILTER } from '@/features/fridge/fridge';

jest.mock('@/api', () => ({ api: { request: jest.fn(), get: jest.fn() } }));

const food = (id: string, name: string): SearchItem => ({ id, name, type: 'food', categoryId: 'c1', unitId: 'u', defaultLocation: 'chill', shelfLives: {} });
const recipe = (id: string, name: string): SearchItem => ({ id, name, type: 'recipe' });
const lot = (id: string, name: string): SearchItem => ({ id, name, type: 'lot', foodId: 'f', quantity: '1', unitId: 'u', location: 'chill', expiresOn: '2026-12-01' });

describe('search logic', () => {
  beforeEach(() => (api.get as jest.Mock).mockReset());

  it('normalizeQuery trims and caps at 100 chars', () => {
    expect(normalizeQuery('  cà chua ')).toBe('cà chua');
    expect(normalizeQuery('x'.repeat(150))).toHaveLength(100);
  });

  it('hasCriteria needs a term or a filter', () => {
    expect(hasCriteria('  ', EMPTY_FILTER)).toBe(false);
    expect(hasCriteria('cà', EMPTY_FILTER)).toBe(true);
    expect(hasCriteria('', { ...EMPTY_FILTER, states: ['expiring'] })).toBe(true);
  });

  it('groupResults splits by type and keeps order', () => {
    const g = groupResults([food('1', 'A'), recipe('2', 'B'), lot('3', 'C'), food('4', 'D')]);
    expect(g.foods.map((i) => i.id)).toEqual(['1', '4']);
    expect(g.recipes.map((i) => i.id)).toEqual(['2']);
    expect(g.lots.map((i) => i.id)).toEqual(['3']);
  });

  it('mergePages drops duplicates by type and id', () => {
    const page = (items: SearchItem[]): SearchPage => ({ items, counts: { food: 0, lot: 0, recipe: 0 }, filterFacets: { categoryId: {}, location: {}, expiryState: {} } });
    expect(mergePages([page([food('1', 'A'), recipe('1', 'A')]), page([food('1', 'A'), lot('2', 'B')])]).map((i) => `${i.type}:${i.id}`)).toEqual(['food:1', 'recipe:1', 'lot:2']);
  });

  it('lotExpiryState follows BR12', () => {
    expect(lotExpiryState('2026-11-29', '2026-11-30', 3)).toBe('expired');
    expect(lotExpiryState('2026-11-30', '2026-11-30', 3)).toBe('expiring');
    expect(lotExpiryState('2026-12-03', '2026-11-30', 3)).toBe('expiring');
    expect(lotExpiryState('2026-12-04', '2026-11-30', 3)).toBe('fresh');
  });

  it('filter helpers toggle, remove and list tags', () => {
    expect(toggleValue(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleValue(['a', 'b'], 'a')).toEqual(['b']);
    const f = { categoryIds: ['c1'], locations: ['chill' as const], states: ['expiring' as const] };
    expect(activeFilterTags(f).map((t) => t.value)).toEqual(['c1', 'chill', 'expiring']);
    expect(removeFilterValue(f, 'states', 'expiring').states).toEqual([]);
  });

  it('fetchSearchPage sends term, filters and cursor and reads counts from facets', async () => {
    (api.get as jest.Mock).mockResolvedValue({
      data: { items: [food('1', 'Cà chua')], facets: { food: 4, lot: 2 }, filterFacets: { categoryId: {}, location: {}, expiryState: {} } },
      nextCursor: 'next',
    });
    const page = await fetchSearchPage('sp', ' ca chua ', { categoryIds: ['c1'], locations: [], states: ['expiring', 'expired'] }, 'cur');
    expect(api.get).toHaveBeenCalledWith('/spaces/sp/search', { q: 'ca chua', categoryId: ['c1'], expiryState: ['expiring', 'expired'], limit: 100, cursor: 'cur' });
    expect(page.counts).toEqual({ food: 4, lot: 2, recipe: 0 });
    expect(page.nextCursor).toBe('next');
  });

  it('fetchSearchPage omits q when empty', async () => {
    (api.get as jest.Mock).mockResolvedValue({ data: { items: [], facets: {}, filterFacets: { categoryId: {}, location: {}, expiryState: {} } } });
    await fetchSearchPage('sp', '', EMPTY_FILTER);
    expect(api.get).toHaveBeenCalledWith('/spaces/sp/search', { limit: 100 });
  });
});
