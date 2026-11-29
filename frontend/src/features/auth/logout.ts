import { api, endSession, newIdempotencyKey } from '@/api';
import { useSpaceStore } from '@/state/space';

/**
 * Đăng xuất (A06, UC02 · B): thu hồi mã làm mới trên máy chủ rồi xóa phiên cục bộ.
 * Mất kết nối hoặc lỗi vẫn xóa phiên trên thiết bị (bước 4a); phiên phía máy chủ tự hết hạn theo BR03.
 * Hủy đăng ký thiết bị nhận thông báo (A15) bổ sung khi bật FCM.
 */
export async function logout(): Promise<void> {
  try {
    await api.request({ method: 'POST', path: '/auth/logout', idempotencyKey: newIdempotencyKey() });
  } catch {
    // 4a: vẫn xóa dữ liệu trên thiết bị.
  }
  useSpaceStore.getState().reset();
  await endSession();
}

export const LOGOUT_MSG = {
  title: 'Đăng xuất?',
  message: 'Bạn có chắc chắn muốn đăng xuất khỏi thiết bị này? Thiết bị sẽ không nhận thông báo của tài khoản cho tới khi đăng nhập lại.',
} as const;
