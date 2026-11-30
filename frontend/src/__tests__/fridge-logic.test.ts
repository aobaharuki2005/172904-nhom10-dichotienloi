import { api } from '@/api';
import { formatLotsTotal, expiryPhrase, fetchPantry, formatGroupQuantity, groupSubtitle, lotSubtitle, pantryStats, unitHints, filterCount, EMPTY_FILTER } from '@/features/fridge/fridge';

jest.mock('@/api', () => ({ api: { get: jest.fn() } }));

const catalog = { categories: [], locations: [], units: [
  { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true },
  { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
  { id: 'u-bia', name: 'bìa', dimension: 'count', factorToBase: 1, isBase: false },
] } as any;

describe('hạn dùng (BR12)', () => {
  it('expiryPhrase', () => {
    expect(expiryPhrase(-1)).toBe('quá hạn 1 ngày');
    expect(expiryPhrase(0)).toBe('hết hạn hôm nay');
    expect(expiryPhrase(3)).toBe('còn 3 ngày');
  });
  it('groupSubtitle một lô và nhiều lô theo hi-fi', () => {
    expect(groupSubtitle({ lotCount: 1, nearestExpiresOn: '2025-12-07' }, '2025-12-08')).toBe('HSD 07/12 · quá hạn 1 ngày');
    expect(groupSubtitle({ lotCount: 2, nearestExpiresOn: '2025-12-09' }, '2025-12-08')).toBe('2 lô · HSD gần nhất 09/12 · còn 1 ngày');
  });
  it('lotSubtitle', () => {
    expect(lotSubtitle({ expiresOn: '2025-12-09' }, '2025-12-08')).toBe('Lô HSD 09/12 · còn 1 ngày');
  });
});

describe('lượng theo đơn vị nhập', () => {
  it('đổi baseQuantity về đơn vị của lô đầu tiên', () => {
    const hints = unitHints([{ foodId: 'f1', dimension: 'mass', unitId: 'u-kg' }, { foodId: 'f1', dimension: 'mass', unitId: 'u-g' }, { foodId: 'f2', dimension: 'count', unitId: 'u-bia' }] as any);
    expect(formatGroupQuantity({ foodId: 'f1', dimension: 'mass', baseQuantity: 1000 }, hints, catalog)).toBe('1 kg');
    expect(formatGroupQuantity({ foodId: 'f1', dimension: 'mass', baseQuantity: 500 }, hints, catalog)).toBe('0,5 kg');
    expect(formatGroupQuantity({ foodId: 'f2', dimension: 'count', baseQuantity: 2 }, hints, catalog)).toBe('2 bìa');
  });
  it('không biết đơn vị thì dùng đơn vị cơ sở', () => {
    expect(formatGroupQuantity({ foodId: 'x', dimension: 'mass', baseQuantity: 200 }, {}, catalog)).toBe('200 g');
    expect(formatGroupQuantity({ foodId: 'x', dimension: 'count', baseQuantity: 3 }, {}, undefined)).toBe('3 cái');
  });
});

describe('thống kê và API', () => {
  it('pantryStats từ facets theo lô', () => {
    expect(pantryStats({ expiryState: { fresh: 3, expiring: 5, expired: 1 } })).toEqual({ total: 9, expiring: 5, expired: 1 });
    expect(pantryStats(undefined)).toEqual({ total: 0, expiring: 0, expired: 0 });
  });
  it('filterCount', () => {
    expect(filterCount(EMPTY_FILTER)).toBe(0);
    expect(filterCount({ locations: ['chill'], categoryIds: ['c'], states: ['expired', 'expiring'] })).toBe(4);
  });
  it('fetchPantry gửi bộ lọc dạng mảng và sắp xếp', async () => {
    (api.get as jest.Mock).mockResolvedValue({ data: { groups: [], facets: { location: {}, expiryState: {}, categoryId: {} } } });
    await fetchPantry('s1', { locations: ['chill', 'door'], categoryIds: ['c1'], states: ['expiring'] }, 'name');
    expect(api.get).toHaveBeenCalledWith('/spaces/s1/lots/summary', { location: ['chill', 'door'], categoryId: ['c1'], expiryState: ['expiring'], sort: 'name', limit: 100 });
    await fetchPantry('s1', EMPTY_FILTER, 'expiry');
    expect((api.get as jest.Mock).mock.calls[1][1]).toEqual({ sort: 'expiry', limit: 100 });
  });
});

describe('formatLotsTotal', () => {
  it('cộng các lô khác đơn vị về đơn vị của lô đầu', () => {
    expect(formatLotsTotal([{ remainingQuantity: 0.4, unitId: 'u-kg' }, { remainingQuantity: 600, unitId: 'u-g' }], catalog)).toBe('1 kg');
    expect(formatLotsTotal([], catalog)).toBe('');
  });
});
