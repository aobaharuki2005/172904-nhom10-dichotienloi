import { Platform } from 'react-native';

import { api, isApiError, startSession, useSessionStore, type Schemas, type Session } from '@/api';

export type LoginFailure =
  | { kind: 'invalid' } // MSG05
  | { kind: 'locked'; minutes: number } // MSG06
  | { kind: 'unverified' } // MSG34
  | { kind: 'disabled'; message: string }
  | { kind: 'offline' } // MSG33
  | { kind: 'unknown'; message: string; traceId?: string };

export const MSG = {
  invalid: 'Email hoặc mật khẩu không đúng.',
  locked: (n: number) => `Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${n} phút.`,
  unverified: (email: string) =>
    `Tài khoản chưa được xác thực. Vui lòng nhập mã xác thực đã được gửi tới ${email} để kích hoạt tài khoản.`,
  offline: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.',
} as const;

/** Chuyển lỗi API của A04 thành tình huống UC02 (BR03). */
export function classifyLoginError(e: unknown): LoginFailure {
  if (!isApiError(e)) return { kind: 'unknown', message: 'Đã xảy ra lỗi. Vui lòng thử lại.' };
  if (e.isOffline) return { kind: 'offline' };
  if (e.code === 3003) return { kind: 'invalid' };
  if (e.code === 3004) return { kind: 'locked', minutes: 15 };
  if (e.code === 3009) return { kind: 'unverified' };
  if (e.code === 3005) return { kind: 'disabled', message: e.message };
  return { kind: 'unknown', message: e.message, traceId: e.traceId };
}

/** Đăng nhập (A04), lưu phiên, rồi chọn không gian gần nhất. Ném LoginFailure khi thất bại. */
export async function login(email: string, password: string, remember: boolean): Promise<void> {
  const deviceId = useSessionStore.getState().deviceId;
  try {
    const r = await api.request<Session>({
      method: 'POST',
      path: '/auth/login',
      auth: false,
      body: {
        email: email.trim().toLowerCase(), password, deviceId,
        ...(Platform.OS === 'web' ? {} : { platform: Platform.OS === 'ios' ? 'ios' : 'android' }),
      },
    });
    await startSession(r.data, remember);
  } catch (e) {
    throw classifyLoginError(e);
  }
}

/** Không gian "gần nhất": lựa chọn đã nhớ trên máy, rồi lastSpaceId của hồ sơ (nếu còn tham gia), rồi nhóm đầu tiên, rồi không gian cá nhân. */
export function pickInitialSpace(
  profile: Schemas['Profile'],
  spaces: Schemas['SpaceBrief'][],
  remembered?: string | null,
): string | null {
  const last = spaces.find((s) => s.id === remembered) ?? spaces.find((s) => s.id === profile.lastSpaceId);
  return (last ?? spaces.find((s) => s.kind === 'family') ?? spaces[0])?.id ?? null;
}
