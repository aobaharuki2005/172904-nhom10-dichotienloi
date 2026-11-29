import * as SecureStore from 'expo-secure-store';

import { api, ApiError, useSessionStore } from '@/api';
import type { Session } from '@/api/client';
import {
  classifyOtpError,
  classifyRegisterError,
  registerAccount,
  resendOtp,
  validateRegisterForm,
  verifyOtp,
  type RegisterForm,
} from '@/features/auth/register';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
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

const http = (status: number, code: number, extra: { retryAfter?: string } = {}) =>
  new ApiError({ kind: 'http', status, code, message: 'm', ...extra });

const valid: RegisterForm = { fullName: 'Lan', email: 'lan@example.com', password: 'MatKhau123', confirm: 'MatKhau123' };

const PW_MSG = 'Mật khẩu không hợp lệ: 8–32 ký tự, có chữ hoa, chữ thường và chữ số.';
const NAME_MSG = 'Họ và tên không hợp lệ: 2–50 ký tự.';
const CONFIRM_MSG = 'Xác nhận mật khẩu không hợp lệ: phải trùng với mật khẩu.';

const session: Session = {
  accessToken: 'a',
  refreshToken: 'r',
  expiresIn: 1800,
  deviceId: 'd',
  sessionId: 's',
  userId: 'u',
};

describe('validateRegisterForm', () => {
  it('dữ liệu hợp lệ không có lỗi', () => {
    expect(validateRegisterForm(valid)).toEqual({});
  });

  describe('họ và tên', () => {
    it('1 ký tự và 51 ký tự đều lỗi fullName', () => {
      expect(validateRegisterForm({ ...valid, fullName: 'A' })).toEqual({ fullName: NAME_MSG });
      expect(validateRegisterForm({ ...valid, fullName: 'A'.repeat(51) })).toEqual({ fullName: NAME_MSG });
    });
    it('2 và 50 ký tự là biên hợp lệ', () => {
      expect(validateRegisterForm({ ...valid, fullName: 'AB' })).toEqual({});
      expect(validateRegisterForm({ ...valid, fullName: 'A'.repeat(50) })).toEqual({});
    });
    it('có dấu tiếng Việt vẫn hợp lệ', () => {
      expect(validateRegisterForm({ ...valid, fullName: 'Nguyễn An' })).toEqual({});
    });
  });

  describe('email', () => {
    it("'abc' và 'a@b' lỗi email", () => {
      expect(validateRegisterForm({ ...valid, email: 'abc' })).toMatchObject({ email: expect.any(String) });
      expect(validateRegisterForm({ ...valid, email: 'a@b' })).toMatchObject({ email: expect.any(String) });
    });
    it("' a@b.c ' hợp lệ sau khi trim; 'a@b.c' hợp lệ", () => {
      expect(validateRegisterForm({ ...valid, email: ' a@b.c ' })).toEqual({});
      expect(validateRegisterForm({ ...valid, email: 'a@b.c' })).toEqual({});
    });
    it('email dài 101 ký tự lỗi', () => {
      const local = 'a'.repeat(101 - '@b.cd'.length);
      const email = `${local}@b.cd`;
      expect(email).toHaveLength(101);
      expect(validateRegisterForm({ ...valid, email })).toMatchObject({ email: expect.any(String) });
    });
  });

  describe('mật khẩu', () => {
    it.each([
      ['Ab1', 'ngắn'],
      ['abcdefgh1', 'thiếu chữ hoa'],
      ['ABCDEFGH1', 'thiếu chữ thường'],
      ['Abcdefghi', 'thiếu chữ số'],
      ['Aa1' + 'b'.repeat(30), '33 ký tự'],
    ])('%s (%s) lỗi password', (password, _label) => {
      expect(validateRegisterForm({ ...valid, password, confirm: password })).toEqual({ password: PW_MSG });
    });

    it('chữ Unicode có dấu vẫn hợp lệ', () => {
      expect(validateRegisterForm({ ...valid, password: 'MậtKhẩu123', confirm: 'MậtKhẩu123' })).toEqual({});
    });
  });

  it('confirm khác password lỗi confirm', () => {
    expect(validateRegisterForm({ ...valid, confirm: 'MatKhau124' })).toEqual({ confirm: CONFIRM_MSG });
  });
});

describe('classifyRegisterError', () => {
  it('409 mã 4003 là emailInUse', () => {
    expect(classifyRegisterError(http(409, 4003))).toEqual({ kind: 'emailInUse' });
  });
  it('429 có Retry-After "30" thì wait 30', () => {
    expect(classifyRegisterError(http(429, 4290, { retryAfter: '30' }))).toEqual({ kind: 'rateLimited', wait: 30 });
  });
  it('429 không có Retry-After thì wait 60', () => {
    expect(classifyRegisterError(http(429, 4290))).toEqual({ kind: 'rateLimited', wait: 60 });
  });
  it('network và timeout là offline', () => {
    expect(classifyRegisterError(new ApiError({ kind: 'network', message: 'x' }))).toEqual({ kind: 'offline' });
    expect(classifyRegisterError(new ApiError({ kind: 'timeout', message: 'x' }))).toEqual({ kind: 'offline' });
  });
  it('500 là unknown kèm message', () => {
    expect(classifyRegisterError(http(500, 9000))).toEqual({ kind: 'unknown', message: 'm' });
  });
  it('giá trị không phải ApiError là unknown', () => {
    expect(classifyRegisterError(new Error('x'))).toMatchObject({ kind: 'unknown' });
  });
});

describe('classifyOtpError', () => {
  it('mã 3006 là invalid', () => {
    expect(classifyOtpError(http(400, 3006))).toEqual({ kind: 'invalid' });
  });
  it('429 là rateLimited', () => {
    expect(classifyOtpError(http(429, 4290, { retryAfter: '45' }))).toEqual({ kind: 'rateLimited', wait: 45 });
  });
  it('network là offline', () => {
    expect(classifyOtpError(new ApiError({ kind: 'network', message: 'x' }))).toEqual({ kind: 'offline' });
  });
  it('lỗi khác là unknown', () => {
    expect(classifyOtpError(http(500, 9000))).toMatchObject({ kind: 'unknown' });
    expect(classifyOtpError(new Error('x'))).toMatchObject({ kind: 'unknown' });
  });
});

describe('registerAccount', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('thành công gọi POST /auth/register với dữ liệu đã chuẩn hóa', async () => {
    request.mockResolvedValue(undefined);

    await registerAccount({ ...valid, fullName: ' Lan ', email: ' Lan@Example.com ' });

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: '/auth/register',
        auth: false,
        body: { fullName: 'Lan', email: 'lan@example.com', password: 'MatKhau123', acceptTerms: true },
      }),
    );
  });

  it('409 mã 4003 reject với emailInUse', async () => {
    request.mockRejectedValue(http(409, 4003));

    await expect(registerAccount(valid)).rejects.toEqual({ kind: 'emailInUse' });
  });
});

describe('verifyOtp', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSessionStore.setState({ session: null, role: null });
  });

  it('thành công gửi body đúng và bắt đầu phiên', async () => {
    request.mockResolvedValue({ data: session });

    await verifyOtp(' Lan@Example.com ', '123456', 'd', 'android');

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: '/auth/otp/verify',
        auth: false,
        body: { email: 'lan@example.com', purpose: 'register', code: '123456', deviceId: 'd', platform: 'android' },
      }),
    );
    expect(useSessionStore.getState().session?.accessToken).toBe('a');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('dicho.session', expect.any(String));
  });

  it('mã 3006 reject invalid và không có phiên', async () => {
    request.mockRejectedValue(http(400, 3006));

    await expect(verifyOtp('lan@example.com', '000000', 'd', 'ios')).rejects.toEqual({ kind: 'invalid' });

    expect(useSessionStore.getState().session).toBeNull();
  });
});

describe('resendOtp', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('gọi POST /auth/otp/resend với purpose register', async () => {
    request.mockResolvedValue(undefined);

    await resendOtp(' Lan@Example.com ');

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: '/auth/otp/resend',
        auth: false,
        body: { email: 'lan@example.com', purpose: 'register' },
      }),
    );
  });

  it('429 reject rateLimited', async () => {
    request.mockRejectedValue(http(429, 4290, { retryAfter: '20' }));

    await expect(resendOtp('lan@example.com')).rejects.toMatchObject({ kind: 'rateLimited', wait: 20 });
  });
});
