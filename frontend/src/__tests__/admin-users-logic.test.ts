import type { AdminUser } from '@/features/admin/admin';
import {
  adminActionError,
  availableActions,
  countByTab,
  filterByTab,
  lastLoginLine,
  lastLoginValue,
  lockConfirmMessage,
  rangeLabel,
  statusChip,
  userInitial,
  validateLockReason,
} from '@/features/admin/users';
import { ApiError } from '@/api';
import { MSG01, MSG33, MSG35 } from '@/features/shared/messages';

const base: AdminUser = {
  id: 'u', email: 'duc@example.com', fullName: 'Đức', systemRole: 'user', status: 'active',
  lastLoginAt: '2025-12-08T09:40:00+07:00', lockReason: null, version: 2,
};
const mk = (o: Partial<AdminUser>): AdminUser => ({ ...base, ...o });

describe('UC24 · logic tài khoản', () => {
  it('đếm và lọc theo trạng thái', () => {
    const list = [mk({ id: '1' }), mk({ id: '2' }), mk({ id: '3', status: 'disabled' }), mk({ id: '4', status: 'pending' })];
    expect(countByTab(list)).toEqual({ all: 4, active: 2, disabled: 1, pending: 1 });
    expect(filterByTab(list, 'disabled').map((u) => u.id)).toEqual(['3']);
    expect(filterByTab(list, 'all')).toHaveLength(4);
  });

  it('chip trạng thái luôn có nhãn chữ', () => {
    expect(statusChip('active')).toEqual({ label: 'Hoạt động', tone: 'green' });
    expect(statusChip('disabled')).toEqual({ label: 'Bị khóa', tone: 'red' });
    expect(statusChip('pending')).toEqual({ label: 'Chờ xác thực', tone: 'gray' });
  });

  it('định dạng đăng nhập gần nhất theo giờ Việt Nam', () => {
    expect(lastLoginLine('2025-12-08T09:40:00+07:00')).toBe('Đăng nhập gần nhất 08/12/2025');
    expect(lastLoginValue('2025-12-08T09:40:00+07:00')).toBe('08/12/2025 09:40');
    expect(lastLoginValue('2025-12-08T23:30:00Z')).toBe('09/12/2025 06:30');
    expect(lastLoginLine(null)).toBe('Chưa đăng nhập');
  });

  it('chữ cái đầu và nhãn khoảng hiển thị', () => {
    expect(userInitial({ fullName: 'đức', email: 'x@y' })).toBe('Đ');
    expect(userInitial({ fullName: ' ', email: 'abc@y' })).toBe('A');
    expect(rangeLabel(5, 5)).toBe('Hiển thị 1–5 / 5 tài khoản');
    expect(rangeLabel(0, 0)).toBe('Hiển thị 0 / 0 tài khoản');
  });

  it('MSG19 khóa tài khoản và lý do bắt buộc', () => {
    expect(lockConfirmMessage('duc@example.com')).toBe(
      'Bạn có chắc chắn muốn khóa tài khoản duc@example.com? Mọi phiên đăng nhập sẽ bị thu hồi và chủ tài khoản nhận thư thông báo.',
    );
    expect(validateLockReason('   ')).toBe(MSG01);
    expect(validateLockReason('Vi phạm')).toBeNull();
  });

  it('nút thao tác theo trạng thái và không tự khóa mình', () => {
    expect(availableActions(mk({}), 'other')).toEqual(['lock', 'grant']);
    expect(availableActions(mk({ systemRole: 'admin' }), 'other')).toEqual(['lock', 'revoke']);
    expect(availableActions(mk({ id: 'me', systemRole: 'admin' }), 'me')).toEqual(['revoke']);
    expect(availableActions(mk({ status: 'disabled' }), 'other')).toEqual(['unlock', 'grant']);
    expect(availableActions(mk({ status: 'pending' }), 'other')).toEqual([]);
  });

  it('thông báo lỗi: MSG33, MSG35, 422 dùng chữ máy chủ', () => {
    const err = (init: ConstructorParameters<typeof ApiError>[0]) => new ApiError(init);
    expect(adminActionError(err({ kind: 'network', message: 'x' }))).toBe(MSG33);
    expect(adminActionError(err({ kind: 'http', message: 'x', status: 409, code: 4002 }))).toBe(MSG35);
    expect(adminActionError(err({ kind: 'http', status: 422, code: 4004, message: 'Không thể tự khóa tài khoản quản trị' }))).toBe('Không thể tự khóa tài khoản quản trị');
    expect(adminActionError(err({ kind: 'http', message: 'x', status: 500 }))).toContain('Không thể thực hiện');
  });
});
