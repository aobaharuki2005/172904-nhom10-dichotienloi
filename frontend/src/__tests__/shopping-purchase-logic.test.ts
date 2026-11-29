import { api } from '@/api';
import { classifyPurchase, needsOnBehalf, purchaseItem, purchaseSummary, savePurchaseDetails, undoPurchase, type ShoppingItem } from '@/features/shopping/shopping';

jest.mock('@/api', () => ({ ...jest.requireActual('@/api/ids'), api: { request: jest.fn(), get: jest.fn() }, newIdempotencyKey: () => 'k' }));

const item = (over: Partial<ShoppingItem>) => ({ id: 'i', listId: 'l', name: 'Cà chua', status: 'to_buy', assigneeId: null, quantity: 1, actualQuantity: null, unitPrice: null, purchasedBy: null, purchasedAt: null, version: 4, ...over }) as ShoppingItem;

describe('needsOnBehalf (BR10, MSG12)', () => {
  it('chỉ khi mặt hàng đang giao cho người khác', () => {
    expect(needsOnBehalf(item({ status: 'assigned', assigneeId: 'u-duc' }), 'u-hieu')).toBe(true);
    expect(needsOnBehalf(item({ status: 'assigned', assigneeId: 'u-hieu' }), 'u-hieu')).toBe(false);
    expect(needsOnBehalf(item({ status: 'to_buy' }), 'u-hieu')).toBe(false);
  });
});

describe('purchaseItem / undoPurchase', () => {
  beforeEach(() => (api.request as jest.Mock).mockReset());

  it('đánh dấu một mặt hàng; mua thay gửi onBehalf', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: { results: [{ itemId: 'i', outcome: 'purchased', current: item({ status: 'purchased' }) }] } });
    await purchaseItem('s1', 'i');
    await purchaseItem('s1', 'i', { onBehalf: true });
    const calls = (api.request as jest.Mock).mock.calls.map((c) => c[0]);
    expect(calls[0]).toEqual(expect.objectContaining({ method: 'POST', path: '/spaces/s1/shopping-items/purchase', body: { items: [{ itemId: 'i' }] } }));
    expect(calls[1].body).toEqual({ items: [{ itemId: 'i', onBehalf: true }] });
  });

  it('hoàn tác gọi undo-purchase', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: { undone: true } });
    await undoPurchase('s1', 'i');
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', path: '/spaces/s1/shopping-items/i/undo-purchase' }));
  });
});

describe('classifyPurchase (MSG35)', () => {
  it('người khác đã mua trước → taken; chính mình hoặc mua mới → purchased', () => {
    expect(classifyPurchase({ outcome: 'already_purchased', current: item({ purchasedBy: 'u-duc' }) }, 'u-hieu')).toBe('taken');
    expect(classifyPurchase({ outcome: 'already_purchased', current: item({ purchasedBy: 'u-hieu' }) }, 'u-hieu')).toBe('purchased');
    expect(classifyPurchase({ outcome: 'purchased', current: item({ purchasedBy: 'u-hieu' }) }, 'u-hieu')).toBe('purchased');
  });
});

describe('savePurchaseDetails', () => {
  beforeEach(() => (api.request as jest.Mock).mockReset().mockResolvedValue({ data: {} }));

  it('không đổi gì thì không gọi API', async () => {
    expect(await savePurchaseDetails('s1', item({ status: 'purchased' }), { actualQuantity: '1.00', unitPrice: null })).toBeNull();
    expect(api.request).not.toHaveBeenCalled();
  });

  it('chỉ gửi phần thay đổi, kèm If-Match là version mặt hàng', async () => {
    await savePurchaseDetails('s1', item({ status: 'purchased', version: 7 }), { actualQuantity: '0.80', unitPrice: 25000 });
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'PATCH', path: '/spaces/s1/shopping-items/i', body: { actualQuantity: '0.80', unitPrice: 25000 }, ifMatch: 7 }));
  });
});

describe('purchaseSummary', () => {
  it('"Đã mua bởi Hiếu · giờ · thành tiền", bỏ phần thiếu', () => {
    const at = new Date(2025, 11, 8, 17, 25).toISOString();
    expect(purchaseSummary(item({ purchasedAt: at, unitPrice: 120000, quantity: 0.5 }), 'Hiếu')).toBe('Đã mua bởi Hiếu · 17:25 · 60.000 ₫');
    expect(purchaseSummary(item({}), undefined)).toBe('Đã mua');
  });
});
