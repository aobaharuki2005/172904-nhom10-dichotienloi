import { api } from '@/api';
import {
  attachFood,
  buildDraft,
  changeLocation,
  createLot,
  editExpiry,
  purchaseDate,
  resultSubtitle,
  stockItems,
  stockSummary,
  suggestedExpiry,
  validateDrafts,
  validateLot,
  type LotForm,
} from '@/features/fridge/stock';

jest.mock('@/api', () => ({ api: { request: jest.fn() } }));
jest.mock('@/api/ids', () => ({ newIdempotencyKey: () => 'key-1' }));

const item = (o: any = {}) => ({ id: 'i1', name: 'Cà chua', foodId: 'f1', unitId: 'u-kg', quantity: 1, actualQuantity: null, unitPrice: 25000, purchasedAt: '2025-12-08T10:30:00Z', status: 'purchased', ...o }) as any;
const food = { id: 'f1', name: 'Cà chua', type: 'food', categoryId: 'c1', unitId: 'u-kg', defaultLocation: 'crisper', shelfLives: { crisper: 7, chill: 3 } } as any;

describe('hạn đề xuất (BR11)', () => {
  it('ngày mua + hạn gợi ý tại vị trí', () => {
    expect(suggestedExpiry('2025-12-08', { crisper: 7 }, 'crisper')).toBe('2025-12-15');
    expect(suggestedExpiry('2025-12-08', { crisper: 7 }, 'chill')).toBe('');
  });
  it('ngày mua theo giờ Việt Nam', () => {
    expect(purchaseDate({ purchasedAt: '2025-12-08T18:00:00Z' }, '2025-12-01')).toBe('2025-12-09');
    expect(purchaseDate({ purchasedAt: null }, '2025-12-01')).toBe('2025-12-01');
  });
});

describe('UC11 · A rà soát', () => {
  it('điền sẵn vị trí mặc định, hạn, thành tiền', () => {
    const d = buildDraft(item(), '2025-12-08', food);
    expect(d).toMatchObject({ location: 'crisper', expiresOn: '2025-12-15', cost: 25000, foodId: 'f1' });
  });
  it('3a: đổi vị trí tính lại hạn trừ khi đã sửa tay', () => {
    const d = buildDraft(item(), '2025-12-08', food);
    expect(changeLocation(d, 'chill').expiresOn).toBe('2025-12-11');
    expect(changeLocation(editExpiry(d, '20/12/2025'), 'chill').expiresOn).toBe('20/12/2025');
  });
  it('E03: hạn trước ngày mua báo MSG14 tại dòng', () => {
    const d = editExpiry(buildDraft(item(), '2025-12-08', food), '01/12/2025');
    const r = validateDrafts([d]);
    expect(r.ok).toBe(false);
    expect(r.drafts[0].error).toBe('Ngày hết hạn không được trước ngày mua.');
  });
  it('hạn để trống ở vị trí không có hạn gợi ý bị chặn tại dòng (backend 400/2002), có hạn gợi ý thì cho qua', () => {
    const d = buildDraft(item(), '2025-12-08', food);
    const noLife = changeLocation(d, 'freezer');
    expect(noLife.expiresOn).toBe('');
    const r = validateDrafts([noLife]);
    expect(r.ok).toBe(false);
    expect(r.drafts[0].error).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(validateDrafts([editExpiry(noLife, '20/12/2025')]).ok).toBe(true);
    expect(validateDrafts([editExpiry(d, '')]).ok).toBe(true);
  });
  it('E01: tên tự do chặn tới khi gắn thực phẩm hoặc bỏ qua', () => {
    const free = buildDraft(item({ foodId: null }), '2025-12-08');
    expect(validateDrafts([free]).ok).toBe(false);
    expect(validateDrafts([{ ...free, skipped: true }]).ok).toBe(true);
    expect(validateDrafts([attachFood(free, food)]).ok).toBe(true);
  });
  it('gửi S14 chỉ với dòng đã chọn, hạn để trống thì không gửi expiresOn', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: { results: [{ itemId: 'i1', outcome: 'stocked' }] } });
    const d = buildDraft(item(), '2025-12-08', food);
    await stockItems('s1', [d, { ...d, itemId: 'i2', expiresOn: '' }]);
    const call = (api.request as jest.Mock).mock.calls[0][0];
    expect(call.path).toBe('/spaces/s1/shopping-items/stock');
    expect(call.body.items[0]).toEqual({ itemId: 'i1', foodId: 'f1', storageLocation: 'crisper', expiresOn: '2025-12-15' });
    expect(call.body.items[1]).toEqual({ itemId: 'i2', foodId: 'f1', storageLocation: 'crisper' });
  });
  it('tóm tắt kết quả: E04 đã có trong tủ', () => {
    const rs = [{ outcome: 'stocked' as const }, { outcome: 'already_stocked' as const }];
    expect(stockSummary(rs)).toEqual({ created: 1, existing: 1 });
    expect(resultSubtitle(rs, 'Nhóm Gia đình')).toBe('1 lô mới · 1 mặt hàng đã có trong tủ');
    expect(resultSubtitle([{ outcome: 'stocked' as const }], 'Nhóm Gia đình')).toBe('1 lô mới · Nhóm Gia đình');
  });
});

describe('UC11 · B biểu mẫu', () => {
  const base: LotForm = { foodId: 'f1', newFood: null, name: 'Sữa', quantity: '2', unitId: 'u1', location: 'door', purchasedOn: '08/12/2025', expiresOn: '15/12/2025', expiryEdited: false, notes: '' };
  it('hợp lệ trả ngày ISO', () => {
    expect(validateLot(base, '2025-12-08')).toEqual({ errors: {}, purchasedOn: '2025-12-08', expiresOn: '2025-12-15' });
  });
  it('MSG01 khi thiếu, MSG16 khi số lượng sai, MSG14 khi hạn trước ngày mua', () => {
    expect(validateLot({ ...base, foodId: null }, '2025-12-08').errors.food).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(validateLot({ ...base, quantity: '' }, '2025-12-08').errors.quantity).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(validateLot({ ...base, quantity: '0,555' }, '2025-12-08').errors.quantity).toBe('Số lượng phải là số dương, tối đa hai chữ số thập phân.');
    expect(validateLot({ ...base, expiresOn: '01/12/2025' }, '2025-12-08').errors.expiresOn).toBe('Ngày hết hạn không được trước ngày mua.');
  });
  it('ngày mua sau hôm nay không hợp lệ', () => {
    expect(validateLot({ ...base, purchasedOn: '09/12/2025' }, '2025-12-08').errors.purchasedOn).toMatch(/không được sau hôm nay/);
  });
  it('B3a: gửi newFood thay cho foodId; hạn đã qua kèm confirmExpired', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: { id: 'lot1' } });
    await createLot('s1', { ...base, foodId: null, newFood: { name: 'Sữa tươi thanh trùng', categoryId: 'c9' } }, '2025-12-08', '2025-12-06', true);
    const body = (api.request as jest.Mock).mock.calls.at(-1)![0].body;
    expect(body).toMatchObject({ newFood: { name: 'Sữa tươi thanh trùng', categoryId: 'c9' }, quantity: '2.00', confirmExpired: true, storageLocation: 'door' });
    expect(body.foodId).toBeUndefined();
  });
});
