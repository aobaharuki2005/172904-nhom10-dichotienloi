import { api, newIdempotencyKey, type Schemas } from '@/api';

import { REPORT_READY_TITLE, type InboxRoute } from './inbox';

type DeviceInput = Schemas['DeviceInput'];

/** A14: đăng ký token FCM của thiết bị. Chưa gọi ở đâu cho tới khi bật FCM (chưa kiểm chứng). */
export async function registerDevice(input: DeviceInput): Promise<void> {
  await api.request({ method: 'POST', path: '/me/devices', body: input, idempotencyKey: newIdempotencyKey() });
}

/** A15: hủy đăng ký thiết bị khi đăng xuất. Chưa gọi cho tới khi bật FCM (chưa kiểm chứng). */
export async function unregisterDevice(deviceId: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/me/devices/${deviceId}`, idempotencyKey: newIdempotencyKey() });
}

/** Màn đích khi nhấn thông báo đẩy: dựa trường `type` (và `route` do backend gửi kèm phân công). */
export function pushRoute(data: Record<string, string | undefined>, title?: string): InboxRoute | null {
  if (data.type === 'expiry') return '/expiring';
  if (data.type === 'assignment' || data.route === 'shopping') return '/shopping';
  if (data.type === 'activity' && title === REPORT_READY_TITLE) return '/statistics';
  return null;
}
