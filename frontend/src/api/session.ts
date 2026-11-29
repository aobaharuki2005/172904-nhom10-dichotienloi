import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import type { Session, TokenStore } from './client';
import { systemRoleFromToken, type SystemRole } from './jwt';

const SESSION_KEY = 'dicho.session';
const DEVICE_KEY = 'dicho.deviceId';

interface SessionState {
  ready: boolean;
  session: Session | null;
  role: SystemRole | null;
  deviceId: string;
}

export const useSessionStore = create<SessionState>(() => ({
  ready: false,
  session: null,
  role: null,
  deviceId: '',
}));

function apply(session: Session | null) {
  useSessionStore.setState({
    session,
    role: session ? systemRoleFromToken(session.accessToken) : null,
  });
}

/** Đọc phiên và deviceId đã lưu khi mở app. */
export async function hydrateSession(): Promise<void> {
  let deviceId = await SecureStore.getItemAsync(DEVICE_KEY);
  if (!deviceId) {
    deviceId = randomUUID();
    await SecureStore.setItemAsync(DEVICE_KEY, deviceId);
  }
  let session: Session | null = null;
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  if (raw) {
    try {
      session = JSON.parse(raw) as Session;
    } catch {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
  }
  useSessionStore.setState({ deviceId, ready: true });
  apply(session);
}

export const secureTokenStore: TokenStore = {
  getSession: () => useSessionStore.getState().session,
  getDeviceId: () => useSessionStore.getState().deviceId,
  async setSession(session) {
    apply(session);
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  },
  async clearSession() {
    apply(null);
    await SecureStore.deleteItemAsync(SESSION_KEY);
  },
};
