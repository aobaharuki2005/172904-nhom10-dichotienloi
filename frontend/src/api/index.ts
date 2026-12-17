import { router } from 'expo-router';

import { createApiClient } from './client';
import { secureTokenStore } from './session';
import { useSpaceStore } from '@/state/space';
import { useToastStore } from '@/state/toast';

export const OVERWRITTEN_MESSAGE = 'Đã lưu thay đổi. Một số trường đã được cập nhật từ người khác.';

function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured;
  if (__DEV__) {
    return 'http://127.0.0.1:58080';
  }
  throw new Error('EXPO_PUBLIC_API_URL is required for release builds.');
}

export const API_BASE_URL = getApiBaseUrl();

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
