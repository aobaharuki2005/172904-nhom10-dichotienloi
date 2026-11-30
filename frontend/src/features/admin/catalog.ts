import { isApiError } from '@/api';
import type { Tone } from '@/theme/colors';
import { GENERIC_ERROR, MSG33, MSG35 } from '@/features/shared/messages';

/** MSG02 theo mẫu "{Tên trường} không hợp lệ: {yêu cầu cụ thể}." */
export function msg02(field: string, requirement: string): string {
  return `${field} không hợp lệ: ${requirement}.`;
}

/** MSG22 nguyên văn Phụ lục C. */
export const MSG22 = 'Dữ liệu danh mục đang được sử dụng nên không thể xóa, chỉ có thể chuyển sang Ngừng sử dụng.';

export function activeChip(active: boolean): { label: string; tone: Tone } {
  return active ? { label: 'Đang dùng', tone: 'green' } : { label: 'Ngừng sử dụng', tone: 'gray' };
}

/** Tên bắt buộc, tối đa 100 ký tự; trả MSG01/MSG02 hoặc null. */
export function validateName(field: string, name: string): string | null {
  const t = name.trim();
  if (!t) return 'Vui lòng nhập đầy đủ các trường bắt buộc.';
  if (t.length > 100) return msg02(field, 'tối đa 100 ký tự');
  return null;
}

/** Phân loại lỗi ghi danh mục: trùng tên 409/4003 (MSG02), đang dùng 422/4004 (MSG22), xung đột phiên bản (MSG35), mất mạng (MSG33). */
export type CatalogFailure = 'duplicate' | 'inUse' | 'conflict' | 'offline' | 'invalid' | 'other';

export function catalogFailure(e: unknown): CatalogFailure {
  if (!isApiError(e)) return 'other';
  if (e.isOffline) return 'offline';
  if (e.status === 409 && e.code === 4003) return 'duplicate';
  if (e.status === 409) return 'conflict';
  if (e.status === 422 && e.code === 4004) return 'inUse';
  if (e.status === 400) return 'invalid';
  return 'other';
}

/** Chữ báo lỗi khi lưu; `duplicateField` là tên trường dùng cho MSG02 khi trùng. */
export function catalogErrorMessage(e: unknown, duplicateField: string, invalidText?: string): string {
  switch (catalogFailure(e)) {
    case 'duplicate':
      return msg02(duplicateField, 'đã tồn tại, vui lòng nhập tên khác');
    case 'inUse':
      return MSG22;
    case 'conflict':
      return MSG35;
    case 'offline':
      return MSG33;
    case 'invalid':
      return invalidText ?? GENERIC_ERROR;
    default:
      return GENERIC_ERROR;
  }
}
