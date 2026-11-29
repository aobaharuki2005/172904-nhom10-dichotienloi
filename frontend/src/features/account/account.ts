import { api, endSession, isApiError, newIdempotencyKey, useSessionStore, type Schemas } from '@/api';

export const ACCOUNT_MSG = {
  offline: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.',
  saveFailed: 'Không thể lưu thay đổi. Vui lòng thử lại.',
  deleteBlocked: 'Bạn là trưởng nhóm. Hãy chuyển quyền cho một thành viên khác trước khi rời nhóm.',
} as const;

export function isAdministrator(): boolean {
  return useSessionStore.getState().role === 'admin';
}

export async function getProfile(): Promise<Schemas['Profile']> {
  return (await api.get<Schemas['Profile']>('/me')).data;
}

export async function updateProfile(input: Schemas['ProfilePatch'], version: number): Promise<number> {
  const result = await api.request<{ version: number }>({ method: 'PATCH', path: '/me', body: input, ifMatch: version });
  return result.data.version;
}

export async function getSettings(): Promise<Schemas['Settings']> {
  return (await api.get<Schemas['Settings']>('/me/settings')).data;
}

/** A13 returns `{ updated: true }`; the caller keeps its optimistic settings state. */
export async function saveSettings(input: Schemas['SettingsInput']): Promise<void> {
  await api.request({ method: 'PUT', path: '/me/settings', body: input, idempotencyKey: newIdempotencyKey() });
}

export async function listNotifications(cursor?: string): Promise<{ items: Schemas['Notification'][]; nextCursor: string | null }> {
  const result = await api.get<{ items: Schemas['Notification'][] }>('/me/notifications', { limit: 20, cursor });
  return { items: result.data.items, nextCursor: result.nextCursor ?? null };
}

export async function markNotificationsRead(ids: string[]): Promise<void> {
  if (!ids.length) return;
  await api.request({ method: 'POST', path: '/me/notifications/read', body: { ids }, idempotencyKey: newIdempotencyKey() });
}

export async function deleteAccount(password: string): Promise<void> {
  await api.request({ method: 'DELETE', path: '/me', body: { password }, idempotencyKey: newIdempotencyKey() });
  await endSession();
}

export function accountErrorMessage(error: unknown): string {
  if (!isApiError(error)) return ACCOUNT_MSG.saveFailed;
  if (error.isOffline) return ACCOUNT_MSG.offline;
  if (error.code === 4004) return ACCOUNT_MSG.deleteBlocked;
  return error.message || ACCOUNT_MSG.saveFailed;
}
