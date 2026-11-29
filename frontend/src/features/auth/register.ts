import { api, isApiError, startSession, type Session } from '@/api';

export const REGISTER_MSG = {
  emailInUse: 'Email này đã được sử dụng. Bạn có thể đăng nhập hoặc khôi phục mật khẩu.', // MSG03
  otpInvalid: 'Mã xác thực không đúng hoặc đã hết hiệu lực.', // MSG04
  offline: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.', // MSG33
  wait: (n: number) => `Vui lòng chờ ${n} giây trước khi yêu cầu gửi lại mã.`, // MSG30
  invalid: (field: string, requirement: string) => `${field} không hợp lệ: ${requirement}.`, // MSG02
  otpExpired: 'Mã đã hết hạn. Hãy yêu cầu mã mới để tiếp tục.', // chữ giao diện, chờ chốt trong hi-fi
} as const;

/** BR02: mã OTP hiệu lực 5 phút, gửi lại sau tối thiểu 60 giây, tối đa 5 lần nhập sai. */
export const OTP_TTL_SECONDS = 5 * 60;
export const OTP_RESEND_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;

export interface RegisterForm {
  fullName: string;
  email: string;
  password: string;
  confirm: string;
}
export type RegisterErrors = Partial<Record<keyof RegisterForm, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length <= 100 && EMAIL_RE.test(trimmed);
}

export function isValidPassword(password: string): boolean {
  const pwLen = [...password].length;
  return pwLen >= 8 && pwLen <= 32 && /\p{Lu}/u.test(password) && /\p{Ll}/u.test(password) && /\p{Nd}/u.test(password);
}

/** Kiểm tra BR01 phía máy khách (cùng quy tắc với backend); trả lỗi theo từng ô, rỗng nghĩa là hợp lệ. */
export function validateRegisterForm(f: RegisterForm): RegisterErrors {
  const e: RegisterErrors = {};
  const nameLen = [...f.fullName.trim()].length;
  if (nameLen < 2 || nameLen > 50) e.fullName = REGISTER_MSG.invalid('Họ và tên', '2–50 ký tự');
  if (!isValidEmail(f.email)) e.email = REGISTER_MSG.invalid('Email', 'định dạng tên@miền.com, tối đa 100 ký tự');
  if (!isValidPassword(f.password)) {
    e.password = REGISTER_MSG.invalid('Mật khẩu', '8–32 ký tự, có chữ hoa, chữ thường và chữ số');
  }
  if (f.confirm !== f.password) e.confirm = REGISTER_MSG.invalid('Xác nhận mật khẩu', 'phải trùng với mật khẩu');
  return e;
}

export type RegisterFailure =
  | { kind: 'emailInUse' } // MSG03
  | { kind: 'rateLimited'; wait: number } // MSG30
  | { kind: 'offline' } // MSG33
  | { kind: 'unknown'; message: string };

function waitSeconds(e: { retryAfter?: string }, fallback: number): number {
  const n = Number(e.retryAfter);
  return Number.isFinite(n) && n > 0 ? Math.ceil(n) : fallback;
}

export function classifyRegisterError(e: unknown): RegisterFailure {
  if (!isApiError(e)) return { kind: 'unknown', message: 'Đã xảy ra lỗi. Vui lòng thử lại.' };
  if (e.isOffline) return { kind: 'offline' };
  if (e.code === 4003) return { kind: 'emailInUse' };
  if (e.status === 429) return { kind: 'rateLimited', wait: waitSeconds(e, OTP_RESEND_SECONDS) };
  return { kind: 'unknown', message: e.message };
}

/** Đăng ký (A01): tạo tài khoản Chờ xác thực và gửi OTP. Email đang chờ xác thực được gửi lại mã (BR04). Ném RegisterFailure. */
export async function registerAccount(f: RegisterForm): Promise<void> {
  try {
    await api.request({
      method: 'POST',
      path: '/auth/register',
      auth: false,
      body: { fullName: f.fullName.trim(), email: f.email.trim().toLowerCase(), password: f.password, acceptTerms: true },
    });
  } catch (e) {
    throw classifyRegisterError(e);
  }
}

export type OtpFailure =
  | { kind: 'invalid' } // MSG04 (mã sai hoặc hết hiệu lực: backend không phân biệt, mã 3006)
  | { kind: 'rateLimited'; wait: number } // MSG30
  | { kind: 'offline' } // MSG33
  | { kind: 'unknown'; message: string };

export function classifyOtpError(e: unknown): OtpFailure {
  if (!isApiError(e)) return { kind: 'unknown', message: 'Đã xảy ra lỗi. Vui lòng thử lại.' };
  if (e.isOffline) return { kind: 'offline' };
  if (e.code === 3006) return { kind: 'invalid' };
  if (e.status === 429) return { kind: 'rateLimited', wait: waitSeconds(e, OTP_RESEND_SECONDS) };
  return { kind: 'unknown', message: e.message };
}

export type OtpPurpose = 'register' | 'reset_password';

/** Xác thực OTP (A02) cho đăng ký: kích hoạt tài khoản, tạo không gian cá nhân và bắt đầu phiên. Ném OtpFailure. */
export async function verifyOtp(email: string, code: string, deviceId: string, platform: 'android' | 'ios'): Promise<void> {
  try {
    const r = await api.request<Session>({
      method: 'POST',
      path: '/auth/otp/verify',
      auth: false,
      body: { email: email.trim().toLowerCase(), purpose: 'register', code, deviceId, platform },
    });
    await startSession(r.data, true);
  } catch (e) {
    throw classifyOtpError(e);
  }
}

/** Xác thực OTP (A02) cho khôi phục mật khẩu: trả về resetToken dùng một lần. Ném OtpFailure. */
export async function verifyResetOtp(email: string, code: string): Promise<string> {
  try {
    const r = await api.request<{ resetToken: string }>({
      method: 'POST',
      path: '/auth/otp/verify',
      auth: false,
      body: { email: email.trim().toLowerCase(), purpose: 'reset_password', code },
    });
    return r.data.resetToken;
  } catch (e) {
    throw classifyOtpError(e);
  }
}

/** Gửi lại mã (A03). Ném OtpFailure. */
export async function resendOtp(email: string, purpose: OtpPurpose = 'register'): Promise<void> {
  try {
    await api.request({
      method: 'POST',
      path: '/auth/otp/resend',
      auth: false,
      body: { email: email.trim().toLowerCase(), purpose },
    });
  } catch (e) {
    throw classifyOtpError(e);
  }
}


/** Đồng hồ OTP: backend không trả thời điểm hết hạn nên tính từ lúc gửi (BR02). */
export function otpClock(sentAt: number, now: number): { expiresIn: number; resendIn: number } {
  const elapsed = Math.max(0, Math.floor((now - sentAt) / 1000));
  return {
    expiresIn: Math.max(0, OTP_TTL_SECONDS - elapsed),
    resendIn: Math.max(0, OTP_RESEND_SECONDS - elapsed),
  };
}

export function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return `${String(m).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
