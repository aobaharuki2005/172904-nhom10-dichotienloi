import { isApiError } from '@/api';
import type { Tone } from '@/theme/colors';
import { formatDateTimeVn, formatDateVn } from '@/features/shared/format';
import { GENERIC_ERROR, MSG01, MSG33, MSG35, failureKind } from '@/features/shared/messages';

import type { AdminUser } from './admin';

export type StatusTab = 'all' | 'active' | 'disabled' | 'pending';

export const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'active', label: 'Hoạt động' },
  { key: 'disabled', label: 'Bị khóa' },
  { key: 'pending', label: 'Chờ xác thực' },
];

export function countByTab(users: AdminUser[]): Record<StatusTab, number> {
  return {
    all: users.length,
    active: users.filter((u) => u.status === 'active').length,
    disabled: users.filter((u) => u.status === 'disabled').length,
    pending: users.filter((u) => u.status === 'pending').length,
  };
}

export function filterByTab(users: AdminUser[], tab: StatusTab): AdminUser[] {
  return tab === 'all' ? users : users.filter((u) => u.status === tab);
}

/** Chip trạng thái luôn có chữ (NFR04): Hoạt động xanh, Bị khóa đỏ, Chờ xác thực xám. */
export function statusChip(status: AdminUser['status']): { label: string; tone: Tone } {
  if (status === 'active') return { label: 'Hoạt động', tone: 'green' };
  if (status === 'disabled') return { label: 'Bị khóa', tone: 'red' };
  return { label: 'Chờ xác thực', tone: 'gray' };
}

export function roleLabel(role: AdminUser['systemRole']): string {
  return role === 'admin' ? 'Quản trị viên' : 'Người dùng';
}

export function userInitial(user: Pick<AdminUser, 'fullName' | 'email'>): string {
  return (user.fullName.trim() || user.email).charAt(0).toUpperCase();
}

/** Dòng phụ ở danh sách: "Đăng nhập gần nhất 08/12/2025" hoặc "Chưa đăng nhập". */
export function lastLoginLine(iso: string | null): string {
  return iso ? `Đăng nhập gần nhất ${formatDateVn(iso)}` : 'Chưa đăng nhập';
}

/** Giá trị ở màn chi tiết: "08/12/2025 09:40" (giờ Việt Nam). */
export function lastLoginValue(iso: string | null): string {
  return iso ? formatDateTimeVn(iso) : 'Chưa đăng nhập';
}

export function rangeLabel(shown: number, total: number): string {
  return shown === 0 ? `Hiển thị 0 / ${total} tài khoản` : `Hiển thị 1–${shown} / ${total} tài khoản`;
}

/** UC24 bước 4: câu xác nhận theo mẫu MSG19 (thao tác, đối tượng, hệ quả). */
export function lockConfirmMessage(email: string): string {
  return `Bạn có chắc chắn muốn khóa tài khoản ${email}? Mọi phiên đăng nhập sẽ bị thu hồi và chủ tài khoản nhận thư thông báo.`;
}

export function roleConfirm(user: Pick<AdminUser, 'email' | 'systemRole'>): { title: string; message: string; action: string } {
  return user.systemRole === 'admin'
    ? {
        title: 'Thu hồi quyền quản trị?',
        message: `Bạn có chắc chắn muốn thu hồi quyền quản trị của ${user.email}? Mọi phiên đăng nhập của tài khoản này sẽ bị thu hồi.`,
        action: 'Thu hồi quyền',
      }
    : {
        title: 'Cấp quyền quản trị?',
        message: `Bạn có chắc chắn muốn cấp quyền quản trị cho ${user.email}? Mọi phiên đăng nhập của tài khoản này sẽ bị thu hồi và tài khoản sẽ không còn dùng được nhóm và tủ lạnh.`,
        action: 'Cấp quyền',
      };
}

/** Lý do khóa bắt buộc (backend: 400 "Cần lý do khóa tài khoản"); trả MSG01 dưới ô khi trống. */
export function validateLockReason(reason: string): string | null {
  return reason.trim() ? null : MSG01;
}

export type UserAction = 'lock' | 'unlock' | 'grant' | 'revoke';

/** Nút trên màn chi tiết: tài khoản Chờ xác thực chưa có thao tác; không tự khóa mình (backend 422). */
export function availableActions(user: AdminUser, selfId: string | undefined): UserAction[] {
  if (user.status === 'pending') return [];
  const actions: UserAction[] = [];
  if (user.status === 'disabled') actions.push('unlock');
  else if (user.id !== selfId) actions.push('lock');
  actions.push(user.systemRole === 'admin' ? 'revoke' : 'grant');
  return actions;
}

/** Thông báo lỗi khi sửa tài khoản: mất kết nối MSG33, xung đột phiên bản MSG35, 422 dùng chữ của máy chủ. */
export function adminActionError(e: unknown): string {
  const kind = failureKind(e);
  if (kind === 'offline') return MSG33;
  if (kind === 'conflict') return MSG35;
  if (isApiError(e) && e.status === 422 && e.message) return e.message;
  return GENERIC_ERROR;
}
