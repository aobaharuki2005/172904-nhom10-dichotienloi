import { api, ApiError } from '@/api';
import { secureTokenStore } from '@/api/session';
import type { Session } from '@/api/client';
import { resendOtp, verifyResetOtp } from '@/features/auth/register';
import {
  changePassword,
  classifyPasswordError,
  requestPasswordReset,
  resetPassword,
  validateChangePasswordForm,
  validateForgotEmail,
  validateResetForm,
} from '@/features/auth/password';

jest.mock('expo-router', () => ({ router: { replace: jest.fn(), push: jest.fn() } }));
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
jest.mock('@/api/session', () => {
  const actual = jest.requireActual('@/api/session');
  return {
    ...actual,
    secureTokenStore: {
      ...actual.secureTokenStore,
      setSession: jest.fn(async () => {}),
    },
  };
});

const request = api.request as jest.Mock;
const setSession = secureTokenStore.setSession as jest.Mock;

const http = (status: number, code: number, extra: { retryAfter?: string } = {}) =>
  new ApiError({ kind: 'http', status, code, message: 'm', ...extra });

const session: Session = {
  accessToken: 'a',
  refreshToken: 'r',
  expiresIn: 1800,
  deviceId: 'd',
  sessionId: 's',
  userId: 'u',
};

describe('validateForgotEmail', () => {
  it('email hợp lệ trả về null', () => {
    expect(validateForgotEmail('lan@example.com')).toBeNull();
  });
  it('email sai định dạng trả về lỗi MSG02', () => {
    expect(typeof validateForgotEmail('invalid')).toBe('string');
  });
});

describe('validateResetForm', () => {
  it('mật khẩu mới hợp lệ và khớp xác nhận trả về object rỗng', () => {
    expect(validateResetForm('MatKhau123', 'MatKhau123')).toEqual({});
  });
  it('mật khẩu yếu trả về lỗi newPassword', () => {
    expect(validateResetForm('weak', 'weak')).toHaveProperty('newPassword');
  });
  it('xác nhận sai trả về lỗi confirm (MSG29)', () => {
    expect(validateResetForm('MatKhau123', 'MatKhau124')).toHaveProperty('confirm');
  });
});

describe('validateChangePasswordForm', () => {
  it('form đổi mật khẩu hợp lệ trả về object rỗng', () => {
    expect(validateChangePasswordForm('OldPass123', 'NewPass123', 'NewPass123')).toEqual({});
  });
  it('mật khẩu hiện tại để trống trả về lỗi', () => {
    expect(validateChangePasswordForm('', 'NewPass123', 'NewPass123')).toHaveProperty('currentPassword');
  });
  it('mật khẩu mới trùng mật khẩu cũ trả về lỗi', () => {
    expect(validateChangePasswordForm('SamePass123', 'SamePass123', 'SamePass123')).toHaveProperty('newPassword');
  });
  it('xác nhận không khớp trả về lỗi confirm (MSG29)', () => {
    expect(validateChangePasswordForm('OldPass123', 'NewPass123', 'WrongConfirm')).toHaveProperty('confirm');
  });
});

describe('classifyPasswordError', () => {
  it('mã 3006 là invalidToken', () => {
    expect(classifyPasswordError(http(400, 3006))).toEqual({
      kind: 'invalidToken',
      message: 'Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hiệu lực.',
    });
  });
  it('mã 2002 là invalidInput', () => {
    expect(classifyPasswordError(http(400, 2002))).toEqual({ kind: 'invalidInput', message: 'm' });
  });
  it('429 là rateLimited', () => {
    expect(classifyPasswordError(http(429, 4290, { retryAfter: '30' }))).toEqual({ kind: 'rateLimited', wait: 30 });
  });
  it('network là offline', () => {
    expect(classifyPasswordError(new ApiError({ kind: 'network', message: 'x' }))).toEqual({ kind: 'offline' });
  });
  it('lỗi khác là unknown', () => {
    expect(classifyPasswordError(new Error('x'))).toMatchObject({ kind: 'unknown' });
  });
});

describe('API functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requestPasswordReset gọi POST /auth/password/forgot với email chuẩn hóa', async () => {
    request.mockResolvedValue(undefined);
    await requestPasswordReset(' Lan@Example.com ');
    expect(request).toHaveBeenCalledWith({
      method: 'POST',
      path: '/auth/password/forgot',
      auth: false,
      body: { email: 'lan@example.com' },
    });
  });

  it('resetPassword gọi POST /auth/password/reset và mã 3006 ném invalidToken', async () => {
    request.mockResolvedValue(undefined);
    await resetPassword('lan@example.com', 'tok', 'NewPass123');
    expect(request).toHaveBeenCalledWith({
      method: 'POST',
      path: '/auth/password/reset',
      auth: false,
      body: { email: 'lan@example.com', resetToken: 'tok', newPassword: 'NewPass123' },
    });

    request.mockRejectedValue(http(400, 3006));
    await expect(resetPassword('lan@example.com', 'bad', 'NewPass123')).rejects.toEqual({
      kind: 'invalidToken',
      message: 'Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hiệu lực.',
    });
  });

  it('changePassword gọi PUT /me/password, setSession và mã 2002 ném invalidInput', async () => {
    request.mockResolvedValue({ data: session });
    await changePassword('Old123', 'New123');
    expect(request).toHaveBeenCalledWith({
      method: 'PUT',
      path: '/me/password',
      auth: true,
      body: { currentPassword: 'Old123', newPassword: 'New123' },
    });
    expect(setSession).toHaveBeenCalledWith(session);

    request.mockRejectedValue(http(400, 2002));
    await expect(changePassword('Bad', 'New123')).rejects.toEqual({ kind: 'invalidInput', message: 'm' });
  });

  it('verifyResetOtp gọi POST /auth/otp/verify với purpose reset_password và trả resetToken', async () => {
    request.mockResolvedValue({ data: { resetToken: 'tok-reset' } });
    const res = await verifyResetOtp('lan@example.com', '482917');
    expect(request).toHaveBeenCalledWith({
      method: 'POST',
      path: '/auth/otp/verify',
      auth: false,
      body: { email: 'lan@example.com', purpose: 'reset_password', code: '482917' },
    });
    expect(res).toBe('tok-reset');
  });

  it('resendOtp gọi POST /auth/otp/resend với purpose reset_password', async () => {
    request.mockResolvedValue(undefined);
    await resendOtp('lan@example.com', 'reset_password');
    expect(request).toHaveBeenCalledWith({
      method: 'POST',
      path: '/auth/otp/resend',
      auth: false,
      body: { email: 'lan@example.com', purpose: 'reset_password' },
    });
  });
});