import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';
import { Platform } from 'react-native';
import { create } from 'zustand';

import type { Session, TokenStore } from './client';
import { systemRoleFromToken, type SystemRole } from './jwt';

const SESSION_KEY = 'dicho.session';
const DEVICE_KEY = 'dicho.deviceId';
const supportsPersistentSession = Platform.OS !== 'web';

interface SessionState {
  ready: boolean;
  session: Session | null;
  role: SystemRole | null;
  deviceId: string;
  /** "Ghi nhớ đăng nhập": bật thì phiên lưu trong SecureStore, tắt thì chỉ giữ trong bộ nhớ. */
  persist: boolean;
}

export const useSessionStore = create<SessionState>(() => ({
  ready: false,
  session: null,
  role: null,
  deviceId: '',
  persist: supportsPersistentSession,
}));

function apply(session: Session | null) {
  useSessionStore.setState({
    session,
    role: session ? systemRoleFromToken(session.accessToken) : null,
  });
}

async function write(session: Session) {
  if (useSessionStore.getState().persist) await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

/** Đọc phiên và deviceId đã lưu khi mở app. */
export async function hydrateSession(): Promise<void> {
  if (!supportsPersistentSession) {
    if (!useSessionStore.getState().ready) {
      useSessionStore.setState({ deviceId: randomUUID(), ready: true });
    }
    return;
  }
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
  useSessionStore.setState({ deviceId, ready: true, persist: true });
  apply(session);
}

/** Bắt đầu phiên sau đăng nhập; `remember` quyết định có lưu qua lần mở app sau hay không. */
export async function startSession(session: Session, remember: boolean): Promise<void> {
  useSessionStore.setState({ persist: remember && supportsPersistentSession });
  apply(session);
  if (!supportsPersistentSession) return;
  if (remember) await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  else await SecureStore.deleteItemAsync(SESSION_KEY);
}

export const secureTokenStore: TokenStore = {
  getSession: () => useSessionStore.getState().session,
  getDeviceId: () => useSessionStore.getState().deviceId,
  async setSession(session) {
    apply(session);
    await write(session);
  },
  async clearSession() {
    apply(null);
    if (supportsPersistentSession) await SecureStore.deleteItemAsync(SESSION_KEY);
  },
};

/** Kết thúc phiên trên thiết bị: xóa bộ nhớ và bản đã lưu (không gọi API). */
export async function endSession(): Promise<void> {
  await secureTokenStore.clearSession();
}
