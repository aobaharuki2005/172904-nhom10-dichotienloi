import { router } from 'expo-router';

import { createApiClient } from './client';
import { secureTokenStore } from './session';
import { useSpaceStore } from '@/state/space';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:58080';

export const api = createApiClient({
  baseUrl: API_BASE_URL,
  tokens: secureTokenStore,
  onSessionExpired: () => {
    useSpaceStore.getState().reset();
    router.replace('/');
  },
});

export * from './client';
export * from './errors';
export { newIdempotencyKey } from './ids';
export { useSessionStore, hydrateSession, startSession, endSession } from './session';
