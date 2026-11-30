import { api } from '@/api';
import { discardLot, discardToast, expiredLots, lotPatch, lotToForm, planUse, relocationOffer, usableLots, validateDiscard, validateLotEdit, lotUnitPrice } from '@/features/fridge/adjust';

jest.mock('@/api', () => ({ api: { request: jest.fn(), get: jest.fn() } }));
jest.mock('@/api/ids', () => ({ newIdempotencyKey: () => 'k' }));

const catalog = { categories: [], locations: [], units: [
  { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true },
  { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
  { id: 'u-bia', name: 'bìa', dimension: 'count', factorToBase: 1, isBase: false },
] } as any;
const lot = (o: any) => ({ id: 'l', foodId: 'f', name: 'Cà chua', unitId: 'u-kg', dimension: 'mass', initialQuantity: 1, remainingQuantity: 1, storageLocation: 'crisper', purchasedOn: '2025-12-05', expiresOn: '2025-12-09', expiryState: 'expiring', lifecycle: 'active', notes: '', version: 3, ...o }) as any;
const a = lot({ id: 'a', remainingQuantity: 0.4, expiresOn: '2025-12-09' });
const b = lot({ id: 'b', remainingQuantity: 0.6, expiresOn: '2025-12-14', expiryState: 'fresh' });

describe('UC13 · B xem trước FEFO', () => {
  it('0,5 kg: hết lô sớm nhất, lô sau còn 0,5 kg (hi-fi B2)', () => {
    const p = planUse('0,5', 'u-kg', usableLots([b, a]), catalog);
    expect(p.error).toBeNull();
    expect(p.lines.map((l) => l.text)).toEqual(['Lô HSD 09/12: 0,4 kg – hết lô, chuyển Đã dùng hết', 'Lô HSD 14/12: 0,1 kg – còn 0,5 kg']);
  });
  it('quy đổi đơn vị: 200 g trên lô kg', () => {
    const p = planUse('200', 'u-g', [a], catalog);
    expect(p.lines[0].text).toBe('Lô HSD 09/12: 0,2 kg – còn 0,2 kg');
  });
  it('E02: vượt tổng còn hiện MSG17 kèm lượng còn lại', () => {
    expect(planUse('2', 'u-kg', usableLots([a, b]), catalog).error).toBe('Lượng nhập vượt quá lượng còn lại (1 kg).');
  });
  it('số lượng sai thì chưa có xem trước', () => {
    expect(planUse('0,555', 'u-kg', [a], catalog)).toEqual({ lines: [], error: null });
  });
  it('lô hết hạn không thuộc FEFO', () => {
    const q = lot({ id: 'q', expiryState: 'expired', expiresOn: '2025-12-07' });
    expect(usableLots([q, a]).map((l) => l.id)).toEqual(['a']);
    expect(expiredLots([q, a]).map((l) => l.id)).toEqual(['q']);
  });
});

describe('UC13 · C bỏ đi', () => {
  it('MSG16 và MSG17', () => {
    const d = lot({ unitId: 'u-bia', remainingQuantity: 2 });
    expect(validateDiscard('x', d, catalog).error).toBe('Số lượng phải là số dương, tối đa hai chữ số thập phân.');
    expect(validateDiscard('3', d, catalog).error).toBe('Lượng nhập vượt quá lượng còn lại (2 bìa).');
    expect(validateDiscard('2', d, catalog).quantity).toBe('2.00');
  });
  it('toast kèm giá trị lãng phí hoặc thiếu giá', () => {
    expect(discardToast({ estimatedWasteCost: 16000 })).toBe('Đã lưu thay đổi. Giá trị lãng phí ước tính 16.000 ₫.');
    expect(discardToast({ estimatedWasteCost: null })).toMatch(/Chưa đủ thông tin giá/);
    expect(discardToast({})).toMatch(/Chưa đủ thông tin giá/);
  });
  it('gửi lý do dạng chữ', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: { remainingQuantity: 0 } });
    await discardLot('s1', 'l1', '2.00', 'Hết hạn');
    expect((api.request as jest.Mock).mock.calls[0][0]).toMatchObject({ path: '/spaces/s1/lots/l1/discard', body: { quantity: '2.00', reason: 'Hết hạn' } });
  });
  it('đơn giá theo đơn vị của lô', () => {
    expect(lotUnitPrice({ totalCost: 16000, initialQuantity: 2, unitId: 'u-bia' }, catalog)).toBe('8.000 ₫/bìa');
    expect(lotUnitPrice({ totalCost: undefined, initialQuantity: 2, unitId: 'u-bia' }, catalog)).toBeNull();
  });
});

describe('UC13 · A sửa lô', () => {
  const l = lot({ remainingQuantity: 0.4, initialQuantity: 1 });
  it('điền sẵn form và chỉ gửi trường đã đổi', () => {
    const f = lotToForm(l);
    expect(f).toEqual({ remaining: '0,4', location: 'crisper', expiresOn: '09/12/2025', notes: '' });
    const v = validateLotEdit(f, l, catalog);
    expect(lotPatch(l, f, v.remaining!, v.expiresOn!)).toEqual({});
    const v2 = validateLotEdit({ ...f, remaining: '0,3', location: 'chill' }, l, catalog);
    expect(lotPatch(l, { ...f, remaining: '0,3', location: 'chill' }, v2.remaining!, v2.expiresOn!)).toEqual({ remainingQuantity: '0.30', storageLocation: 'chill' });
  });
  it('MSG16, MSG14, vượt lượng nhập ban đầu, cho phép 0', () => {
    const f = lotToForm(l);
    expect(validateLotEdit({ ...f, remaining: '0,555' }, l, catalog).errors.remaining).toMatch(/hai chữ số thập phân/);
    expect(validateLotEdit({ ...f, remaining: '2' }, l, catalog).errors.remaining).toMatch(/không được vượt quá lượng nhập ban đầu \(1 kg\)/);
    expect(validateLotEdit({ ...f, remaining: '0' }, l, catalog)).toMatchObject({ errors: {}, remaining: '0' });
    expect(validateLotEdit({ ...f, expiresOn: '01/12/2025' }, l, catalog).errors.expiresOn).toBe('Ngày hết hạn không được trước ngày mua.');
  });
  it('3a: gợi ý hạn theo vị trí mới tính từ hôm nay', () => {
    expect(relocationOffer('Thịt ba chỉ', 'freezer', { freezer: 120 }, '2025-12-08')).toMatchObject({ expiresOn: '2026-04-07', message: 'Thịt ba chỉ ở Ngăn đông dùng được 120 ngày. Đổi ngày hết hạn thành 07/04/2026 (tính từ hôm nay)?' });
    expect(relocationOffer('X', 'door', {}, '2025-12-08')).toBeNull();
  });
});
