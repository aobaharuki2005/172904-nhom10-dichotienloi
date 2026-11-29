import { api } from '@/api';
import { assignedCount, assignItems, assignResultMessage, splitAssignable, type ShoppingItem } from '@/features/shopping/shopping';

jest.mock('@/api', () => ({ ...jest.requireActual('@/api/ids'), api: { request: jest.fn(), get: jest.fn() }, newIdempotencyKey: () => 'k' }));

const item = (over: Partial<ShoppingItem>) => ({ id: 'i', listId: 'l', name: 'x', status: 'to_buy', assigneeId: null, version: 1, ...over }) as ShoppingItem;

describe('splitAssignable (BR10)', () => {
  it('chỉ Cần mua và Đã phân công được giao; đã mua, đã nhập tủ, bỏ qua bị bỏ qua', () => {
    const items = [item({ id: 'a', status: 'to_buy' }), item({ id: 'b', status: 'assigned' }), item({ id: 'c', status: 'purchased' }), item({ id: 'd', status: 'stocked' }), item({ id: 'e', status: 'skipped' })];
    const r = splitAssignable(items);
    expect(r.assignable.map((i) => i.id)).toEqual(['a', 'b']);
    expect(r.skipped.map((i) => i.id)).toEqual(['c', 'd', 'e']);
  });
});

describe('assignedCount và thông báo', () => {
  it('đếm mặt hàng đang giao cho một người', () => {
    const items = [item({ status: 'assigned', assigneeId: 'u1' }), item({ status: 'assigned', assigneeId: 'u1' }), item({ status: 'assigned', assigneeId: 'u2' }), item({ status: 'purchased', assigneeId: 'u1' })];
    expect(assignedCount(items, 'u1')).toBe(2);
    expect(assignedCount(items, 'u3')).toBe(0);
  });
  it('MSG10 khi không bỏ qua; chữ E05 khi có mặt hàng bị bỏ qua', () => {
    expect(assignResultMessage(2, 0)).toBe('Đã lưu thay đổi.');
    expect(assignResultMessage(1, 1)).toBe('Đã giao 1 mặt hàng. Bỏ qua 1 mặt hàng đã mua.');
  });
});

describe('assignItems', () => {
  beforeEach(() => (api.request as jest.Mock).mockReset().mockResolvedValue({ data: {} }));

  it('giao từng mặt hàng bằng PUT kèm If-Match là version mặt hàng, bỏ qua mặt hàng đã mua', async () => {
    const r = await assignItems('s1', [item({ id: 'a', version: 3 }), item({ id: 'b', status: 'purchased' }), item({ id: 'c', version: 5 })], 'u-duc');
    expect(r).toEqual({ done: 2, skipped: 1 });
    const calls = (api.request as jest.Mock).mock.calls.map((c) => c[0]);
    expect(calls).toEqual([
      expect.objectContaining({ method: 'PUT', path: '/spaces/s1/shopping-items/a/assignee', body: { userId: 'u-duc' }, ifMatch: 3 }),
      expect.objectContaining({ method: 'PUT', path: '/spaces/s1/shopping-items/c/assignee', body: { userId: 'u-duc' }, ifMatch: 5 }),
    ]);
  });

  it('bỏ phân công chỉ gọi DELETE cho mặt hàng đang có người được giao', async () => {
    const r = await assignItems('s1', [item({ id: 'a', status: 'assigned', assigneeId: 'u1', version: 2 }), item({ id: 'b' })], null);
    expect(r).toEqual({ done: 1, skipped: 0 });
    expect(api.request).toHaveBeenCalledTimes(1);
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'DELETE', path: '/spaces/s1/shopping-items/a/assignee', ifMatch: 2 }));
  });

  it('lỗi đầu tiên (ví dụ 403) dừng ngay, không gọi tiếp', async () => {
    (api.request as jest.Mock).mockRejectedValueOnce(Object.assign(new Error('x'), { status: 403 }));
    await expect(assignItems('s1', [item({ id: 'a' }), item({ id: 'b' })], 'u')).rejects.toThrow('x');
    expect(api.request).toHaveBeenCalledTimes(1);
  });
});
