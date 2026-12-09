import { isApiError } from '@/api';

export const LOAD_MSG = {
  offline: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.',
  failed: 'Không thể tải dữ liệu. Vui lòng thử lại.',
} as const;

/** Câu báo khi tải dữ liệu đầu màn thất bại: MSG33 nếu mất kết nối, còn lại câu chung. */
export function loadErrorMessage(error: unknown): string {
  return isApiError(error) && error.isOffline ? LOAD_MSG.offline : LOAD_MSG.failed;
}
