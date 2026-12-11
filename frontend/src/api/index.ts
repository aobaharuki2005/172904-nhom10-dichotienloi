import { router } from 'expo-router';

import { createApiClient } from './client';
import { secureTokenStore } from './session';
import { useSpaceStore } from '@/state/space';
import { useToastStore } from '@/state/toast';

export const OVERWRITTEN_MESSAGE = 'Đã lưu thay đổi. Một số trường đã được cập nhật từ người khác.';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:58080';

export const api = createApiClient({
  baseUrl: API_BASE_URL,
  tokens: secureTokenStore,
  onSessionExpired: () => {
    useSpaceStore.getState().reset();
    router.replace('/');
  },
  // Hoãn một nhịp để thông báo này thay toast "Đã lưu thay đổi." do màn gọi hiển thị ngay sau.
  onOverwritten: () => setTimeout(() => useToastStore.getState().show(OVERWRITTEN_MESSAGE), 0),
});

export * from './client';
export * from './errors';
export { newIdempotencyKey } from './ids';
export { useSessionStore, hydrateSession, startSession, endSession } from './session';
