/**
 * @jest-environment node
 */
/// <reference types="node" />
// Chạy với backend local thật: `npm run test:integration` (cần `make run`, Mailpit, Docker).
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import { createApiClient, type Schemas, type Session, type TokenStore } from '../client';
import { ApiError } from '../errors';
import { systemRoleFromToken } from '../jwt';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const API = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:58080';
const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:58025';

async function latestOtp(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    const id = list.messages?.[0]?.ID;
    if (id) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const code = String(msg.Text ?? '').match(/\b(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Không thấy OTP cho ${email}`);
}

describe('HTTP client với backend thật', () => {
  const deviceId = randomUUID();
  const email = `fe-it-${Date.now()}@example.com`;
  const password = 'MatKhau123';
  let current: Session | null = null;
  const tokens: TokenStore = {
    getSession: () => current,
    setSession: (s) => {
      current = s;
    },
    clearSession: () => {
      current = null;
    },
    getDeviceId: () => deviceId,
  };
  const client = createApiClient({ baseUrl: API, tokens, fetch: globalThis.fetch });

  it('đăng ký, xác thực OTP, đọc hồ sơ, refresh, cấp quyền quản trị', async () => {
    const reg = await client.request<{ userId: string; status: string }>({
      method: 'POST',
      path: '/auth/register',
      auth: false,
      body: { fullName: 'Kiểm thử FE', email, password, acceptTerms: true },
    });
    expect(reg.data.status).toBe('pending');

    const verified = await client.request<Session>({
      method: 'POST',
      path: '/auth/otp/verify',
      auth: false,
      body: { email, purpose: 'register', code: await latestOtp(email), deviceId, platform: 'android' },
    });
    await tokens.setSession(verified.data);
    expect(systemRoleFromToken(verified.data.accessToken)).toBe('user');

    const me = await client.get<Schemas['Profile']>('/me');
    expect(me.data.email).toBe(email);

    const spaces = await client.get<Schemas['SpaceBrief'][] | { spaces: Schemas['SpaceBrief'][] }>('/spaces');
    expect(JSON.stringify(spaces.data)).toContain('personal');

    const wrong = await client.get('/spaces/00000000-0000-4000-8000-000000000000').catch((e) => e);
    expect(wrong).toBeInstanceOf(ApiError);
    expect(wrong.status).toBeGreaterThanOrEqual(400);
    expect(wrong.traceId).toMatch(/^[0-9a-f]{32}$/);

    // Đổi vai trò làm token cũ hết hiệu lực; client phải tự refresh và nhận claim mới.
    execFileSync(path.resolve(__dirname, '../../../scripts/make-admin.sh'), [email, 'admin'], { stdio: 'pipe' });
    const before = current!.refreshToken;
    const meAgain = await client.get<Schemas['Profile']>('/me');
    expect(meAgain.data.email).toBe(email);
    expect(current!.refreshToken).not.toBe(before);
    expect(systemRoleFromToken(current!.accessToken)).toBe('admin');

    const logs = await client.get<{ items: Schemas['Audit'][] }>('/admin/audit-logs', { limit: 25 });
    expect(Array.isArray(logs.data.items)).toBe(true);
    expect(logs.data.items.length).toBeLessThanOrEqual(25);

    const logout = await client.request({ method: 'POST', path: '/auth/logout', idempotencyKey: randomUUID() });
    expect(logout.status).toBe(200);
  }, 60_000);
});
