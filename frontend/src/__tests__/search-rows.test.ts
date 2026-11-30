import { buildLotRows, foodRowSubtitle, groupsLots } from '@/features/search/rows';
import { EMPTY_FILTER } from '@/features/fridge/fridge';
import type { SearchFood, SearchLot } from '@/features/search/search';

const catalog = {
  categories: [{ id: 'c-rau', name: 'Rau củ' }],
  locations: [],
  units: [
    { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true },
    { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
  ],
} as never;

const lot = (id: string, expiresOn: string, quantity: string): SearchLot => ({ id, name: 'Cà chua', foodId: 'f1', type: 'lot', quantity, unitId: 'u-kg', location: 'crisper', expiresOn });
const TODAY = '2026-11-30';

describe('search rows', () => {
  it('groups lots of the same food into one row (hi-fi 02)', () => {
    const rows = buildLotRows([lot('l2', '2026-12-06', '0.60'), lot('l1', '2026-12-01', '0.40')], catalog, TODAY, 3, true);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ foodId: 'f1', name: 'Cà chua', dimension: 'mass', quantity: '1 kg', state: 'expiring' });
    expect(rows[0].subtitle).toBe('2 lô · HSD gần nhất 01/12 · còn 1 ngày');
  });

  it('shows one row per lot when filtering by state or location (hi-fi 04)', () => {
    const rows = buildLotRows([lot('l1', '2026-12-01', '0.40'), lot('l2', '2026-12-06', '0.60')], catalog, TODAY, 3, false);
    expect(rows.map((r) => r.key)).toEqual(['l1', 'l2']);
    expect(rows[0].subtitle).toBe('Lô HSD 01/12 · còn 1 ngày');
    expect(rows[1].state).toBe('fresh');
  });

  it('groupsLots is false only for state or location filters', () => {
    expect(groupsLots(EMPTY_FILTER)).toBe(true);
    expect(groupsLots({ ...EMPTY_FILTER, categoryIds: ['c'] })).toBe(true);
    expect(groupsLots({ ...EMPTY_FILTER, states: ['expiring'] })).toBe(false);
    expect(groupsLots({ ...EMPTY_FILTER, locations: ['chill'] })).toBe(false);
  });

  it('foodRowSubtitle names the category', () => {
    const food = { id: 'f', name: 'Cà chua', type: 'food', categoryId: 'c-rau', unitId: 'u-kg', defaultLocation: 'crisper', shelfLives: {} } as SearchFood;
    expect(foodRowSubtitle(food, catalog)).toBe('Rau củ · Thêm vào tủ');
    expect(foodRowSubtitle({ ...food, categoryId: null }, catalog)).toBe('Thêm vào tủ');
  });
});
