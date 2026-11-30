import { api } from '@/api';
import { fetchAdminConfigs, fetchAdminUsers, patchAdminUser, putAdminConfigs } from '@/features/admin/admin';

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  api: { get: jest.fn(), request: jest.fn() },
  newIdempotencyKey: () => 'key-1',
}));

const get = api.get as jest.Mock;
const request = api.request as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('D01 danh sách tài khoản', () => {
  it('đi hết các trang và truyền q đã cắt khoảng trắng', async () => {
    get
      .mockResolvedValueOnce({ data: { items: [{ id: 'a' }] }, nextCursor: 'c2' })
      .mockResolvedValueOnce({ data: { items: [{ id: 'b' }] }, nextCursor: undefined });
    const users = await fetchAdminUsers('  quan ');
    expect(users.map((u) => u.id)).toEqual(['a', 'b']);
    expect(get).toHaveBeenNthCalledWith(1, '/admin/users', { q: 'quan', limit: 100, cursor: undefined });
    expect(get).toHaveBeenNthCalledWith(2, '/admin/users', { q: 'quan', limit: 100, cursor: 'c2' });
  });

  it('không gửi q khi rỗng', async () => {
    get.mockResolvedValueOnce({ data: { items: [] } });
    await fetchAdminUsers('   ');
    expect(get).toHaveBeenCalledWith('/admin/users', { q: undefined, limit: 100, cursor: undefined });
  });
});

describe('D02 sửa tài khoản', () => {
  it('PATCH kèm If-Match là version và Idempotency-Key', async () => {
    request.mockResolvedValue({ data: { id: 'u1', status: 'disabled' } });
    await patchAdminUser('u1', { status: 'disabled', lockReason: 'Vi phạm' }, 3);
    expect(request).toHaveBeenCalledWith({
      method: 'PATCH',
      path: '/admin/users/u1',
      body: { status: 'disabled', lockReason: 'Vi phạm' },
      ifMatch: 3,
      idempotencyKey: 'key-1',
    });
  });
});

describe('D08/D09 cấu hình', () => {
  it('gom danh sách khóa → giá trị', async () => {
    get.mockResolvedValue({
      data: {
        items: [
          { key: 'group.maxMembers', value: 10 },
          { key: 'reminder.runAt', value: '08:00' },
          { key: 'suggest.weights', value: { r: 0.6, e: 0.3, f: 0.1 } },
        ],
      },
    });
    const map = await fetchAdminConfigs();
    expect(map['group.maxMembers']).toBe(10);
    expect(map['reminder.runAt']).toBe('08:00');
    expect(map['suggest.weights']).toEqual({ r: 0.6, e: 0.3, f: 0.1 });
  });

  it('PUT gói giá trị trong values', async () => {
    request.mockResolvedValue({ data: { updated: 1 } });
    expect(await putAdminConfigs({ 'group.maxMembers': 12 })).toBe(1);
    expect(request).toHaveBeenCalledWith({
      method: 'PUT',
      path: '/admin/configs',
      body: { values: { 'group.maxMembers': 12 } },
      idempotencyKey: 'key-1',
    });
  });
});
