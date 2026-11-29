import * as SecureStore from 'expo-secure-store';

import { api, ApiError, startSession, useSessionStore } from '@/api';
import type { Session } from '@/api/client';
import { logout } from '@/features/auth/logout';
import { useSpaceStore } from '@/state/space';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'idem-key-1') }));
jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(async () => {}),
  getItemAsync: jest.fn(async () => null),
  deleteItemAsync: jest.fn(async () => {}),
}));
jest.mock('@/api', () => {
  const actual = jest.requireActual('@/api');
  return {
    ...actual,
    api: { request: jest.fn() },
  };
});

const request = api.request as jest.Mock;

const session: Session = {
  accessToken: 'a',
  refreshToken: 'r',
  expiresIn: 1800,
  deviceId: 'd',
  sessionId: 's',
  userId: 'u',
};

async function signedIn() {
  await startSession(session, true);
  useSpaceStore.getState().setSpaceId('s1');
}

function expectLoggedOutLocally() {
  expect(useSessionStore.getState().session).toBeNull();
  expect(useSessionStore.getState().role).toBeNull();
  expect(useSpaceStore.getState().spaceId).toBeNull();
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('dicho.session');
}

describe('Đăng xuất (UC02 · B)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSessionStore.setState({ session: null, role: null });
    useSpaceStore.setState({ spaceId: null });
  });

  it('thành công: gọi /auth/logout rồi xóa phiên và không gian đang chọn', async () => {
    request.mockResolvedValue(undefined);
    await signedIn();

    await logout();

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: '/auth/logout',
        idempotencyKey: 'idem-key-1',
      }),
    );
    expectLoggedOutLocally();
  });

  it('mất kết nối: không ném lỗi và vẫn xóa phiên trên thiết bị', async () => {
    request.mockRejectedValue(new ApiError({ kind: 'network', message: 'x' }));
    await signedIn();

    await expect(logout()).resolves.toBeUndefined();

    expectLoggedOutLocally();
  });

  it('máy chủ trả 401 (mã 3001): không ném lỗi và vẫn xóa phiên', async () => {
    request.mockRejectedValue(new ApiError({ kind: 'http', message: 'unauthorized', status: 401, code: 3001 }));
    await signedIn();

    await expect(logout()).resolves.toBeUndefined();

    expectLoggedOutLocally();
  });
});
