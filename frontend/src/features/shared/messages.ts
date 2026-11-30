import { isApiError } from '@/api';

/** Chữ thông báo dùng chung (Phụ lục C). */
export const MSG33 = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
export const MSG35 = 'Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục.';
export const MSG01 = 'Vui lòng nhập đầy đủ các trường bắt buộc.';
export const MSG10 = 'Đã lưu thay đổi.';
export const MSG16 = 'Số lượng phải là số dương, tối đa hai chữ số thập phân.';
export const MSG18 = 'Không tìm thấy kết quả phù hợp.';
export const GENERIC_ERROR = 'Không thể thực hiện thao tác. Vui lòng thử lại.';

export type FailureKind = 'offline' | 'conflict' | 'forbidden' | 'notFound' | 'invalid' | 'other';

/** Phân loại lỗi API để màn hình chọn thông báo: mất kết nối (MSG33), xung đột (MSG35), không có quyền, không tìm thấy, dữ liệu sai. */
export function failureKind(e: unknown): FailureKind {
  if (!isApiError(e)) return 'other';
  if (e.isOffline) return 'offline';
  if (e.status === 409) return 'conflict';
  if (e.status === 403) return 'forbidden';
  if (e.status === 404) return 'notFound';
  if (e.status === 400 || e.status === 422) return 'invalid';
  return 'other';
}

export function failureMessage(e: unknown): string {
  const kind = failureKind(e);
  if (kind === 'offline') return MSG33;
  if (kind === 'conflict') return MSG35;
  return GENERIC_ERROR;
}
