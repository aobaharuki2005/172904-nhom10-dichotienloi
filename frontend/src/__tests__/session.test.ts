import * as SecureStore from 'expo-secure-store';

import { secureTokenStore, startSession, useSessionStore } from '@/api/session';
import type { Session } from '@/api/client';

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(async () => {}),
  getItemAsync: jest.fn(async () => null),
  deleteItemAsync: jest.fn(async () => {}),
}));

const session = (n: number): Session => ({
  accessToken: `a${n}`,
  refreshToken: `r${n}`,
  expiresIn: 1800,
  deviceId: 'd',
  sessionId: 's',
  userId: 'u',
});

describe('Ghi nhớ đăng nhập', () => {
  beforeEach(() => jest.clearAllMocks());

  it('bật: lưu phiên và lưu lại cả khi refresh', async () => {
    await startSession(session(1), true);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('dicho.session', JSON.stringify(session(1)));
    await secureTokenStore.setSession(session(2));
    expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith('dicho.session', JSON.stringify(session(2)));
  });

  it('tắt: chỉ giữ trong bộ nhớ, xóa bản đã lưu và không lưu khi refresh', async () => {
    await startSession(session(1), false);
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('dicho.session');
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    await secureTokenStore.setSession(session(2));
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    expect(useSessionStore.getState().session?.refreshToken).toBe('r2');
  });
});
