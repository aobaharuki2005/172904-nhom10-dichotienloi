import { api, isApiError, type Session } from '@/api';
import { secureTokenStore } from '@/api/session';

import { OTP_RESEND_SECONDS, REGISTER_MSG, isValidEmail, isValidPassword } from './register';

export const PASSWORD_MSG = {
  mismatch: 'Mật khẩu xác nhận không khớp.', // MSG29
  saved: 'Đã lưu thay đổi.', // MSG10
  offline: REGISTER_MSG.offline, // MSG33
  wait: REGISTER_MSG.wait, // MSG30
  invalid: REGISTER_MSG.invalid, // MSG02
  resetInvalid: 'Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hiệu lực.',
} as const;

export interface ResetPasswordErrors {
  newPassword?: string;
  confirm?: string;
}

export interface ChangePasswordErrors {
  currentPassword?: string;
  newPassword?: string;
  confirm?: string;
}

export function validateForgotEmail(email: string): string | null {
  if (!isValidEmail(email)) {
    return PASSWORD_MSG.invalid('Email', 'định dạng tên@miền.com, tối đa 100 ký tự');
  }
  return null;
}

export function validateResetForm(newPassword: string, confirm: string): ResetPasswordErrors {
  const e: ResetPasswordErrors = {};
  if (!isValidPassword(newPassword)) {
    e.newPassword = PASSWORD_MSG.invalid('Mật khẩu mới', '8–32 ký tự, có chữ hoa, chữ thường và chữ số');
  }
  if (confirm !== newPassword) e.confirm = PASSWORD_MSG.mismatch;
  return e;
}

export function validateChangePasswordForm(
  currentPassword: string,
  newPassword: string,
  confirm: string,
): ChangePasswordErrors {
  const e: ChangePasswordErrors = {};
  if (currentPassword === '') {
    e.currentPassword = PASSWORD_MSG.invalid('Mật khẩu hiện tại', 'không được để trống');
  }
  if (!isValidPassword(newPassword)) {
    e.newPassword = PASSWORD_MSG.invalid('Mật khẩu mới', '8–32 ký tự, có chữ hoa, chữ thường và chữ số');
  } else if (newPassword === currentPassword) {
    e.newPassword = PASSWORD_MSG.invalid('Mật khẩu mới', 'phải khác mật khẩu hiện tại');
  }
  if (confirm !== newPassword) e.confirm = PASSWORD_MSG.mismatch;
  return e;
}

export type PasswordFailure =
  | { kind: 'invalidToken'; message: string }
  | { kind: 'invalidInput'; message: string }
  | { kind: 'rateLimited'; wait: number }
  | { kind: 'offline' }
  | { kind: 'unknown'; message: string };

function waitSeconds(e: { retryAfter?: string }, fallback: number): number {
  const n = Number(e.retryAfter);
  return Number.isFinite(n) && n > 0 ? Math.ceil(n) : fallback;
}

export function classifyPasswordError(e: unknown): PasswordFailure {
  if (!isApiError(e)) return { kind: 'unknown', message: 'Đã xảy ra lỗi. Vui lòng thử lại.' };
  if (e.isOffline) return { kind: 'offline' };
  if (e.code === 3006) return { kind: 'invalidToken', message: PASSWORD_MSG.resetInvalid };
  if (e.code === 2002) return { kind: 'invalidInput', message: e.message };
  if (e.status === 429) return { kind: 'rateLimited', wait: waitSeconds(e, OTP_RESEND_SECONDS) };
  return { kind: 'unknown', message: e.message };
}

/** Yêu cầu gửi mã OTP khôi phục mật khẩu (A07). Luôn thành công nếu không mất mạng. */
export async function requestPasswordReset(email: string): Promise<void> {
  try {
    await api.request({
      method: 'POST',
      path: '/auth/password/forgot',
      auth: false,
      body: { email: email.trim().toLowerCase() },
    });
  } catch (e) {
    throw classifyPasswordError(e);
  }
}

/** Đặt lại mật khẩu bằng resetToken (A08). Thu hồi mọi phiên cũ trên máy chủ. */
export async function resetPassword(email: string, resetToken: string, newPassword: string): Promise<void> {
  try {
    await api.request({
      method: 'POST',
      path: '/auth/password/reset',
      auth: false,
      body: { email: email.trim().toLowerCase(), resetToken, newPassword },
    });
  } catch (e) {
    throw classifyPasswordError(e);
  }
}

/** Đổi mật khẩu khi đang đăng nhập (A11): cập nhật phiên mới cho thiết bị hiện tại. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  try {
    const r = await api.request<Session>({
      method: 'PUT',
      path: '/me/password',
      auth: true,
      body: { currentPassword, newPassword },
    });
    await secureTokenStore.setSession(r.data);
  } catch (e) {
    throw classifyPasswordError(e);
  }
}
