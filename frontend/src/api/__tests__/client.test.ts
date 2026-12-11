import { createApiClient, type Session, type TokenStore } from '../client';
import { ApiError } from '../errors';
import { systemRoleFromToken } from '../jwt';

type Call = { url: string; init: RequestInit };

function res(status: number, body?: unknown, headers: Record<string, string> = {}) {
  const h = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null },
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  } as unknown as Response;
}

function session(n: number): Session {
  return {
    accessToken: `access-${n}`,
    refreshToken: `refresh-${n}`,
    expiresIn: 1800,
    deviceId: '11111111-1111-4111-8111-111111111111',
    sessionId: '22222222-2222-4222-8222-222222222222',
    userId: '33333333-3333-4333-8333-333333333333',
  };
}

function memoryTokens(initial: Session | null): TokenStore & { current: Session | null } {
  const store = {
    current: initial,
    getSession: () => store.current,
    setSession: (s: Session) => {
      store.current = s;
    },
    clearSession: () => {
      store.current = null;
    },
    getDeviceId: () => '11111111-1111-4111-8111-111111111111',
  };
  return store;
}

function setup(handler: (call: Call) => Response | Promise<Response>, initial: Session | null = session(1)) {
  const calls: Call[] = [];
  const tokens = memoryTokens(initial);
  const onSessionExpired = jest.fn();
  const onOverwritten = jest.fn();
  const fetchMock = jest.fn(async (url: string, init: RequestInit) => {
    const call = { url, init };
    calls.push(call);
    return handler(call);
  });
  const client = createApiClient({
    baseUrl: 'http://api.test/',
    tokens,
    fetch: fetchMock as unknown as typeof fetch,
    onSessionExpired,
    onOverwritten,
  });
  return { client, calls, tokens, onSessionExpired, onOverwritten };
}

const header = (c: Call, name: string) => (c.init.headers as Record<string, string>)[name];

describe('createApiClient', () => {
  it('gửi header hợp đồng và đọc data, nextCursor', async () => {
    const { client, calls } = setup(() => res(200, { code: 1000, data: { ok: 1 }, meta: { nextCursor: 'c2' } }));
    const r = await client.request<{ ok: number }>({
      method: 'PATCH',
      path: '/spaces/s1/lots/l1',
      query: { location: 'chill', cursor: undefined, empty: '' },
      body: { note: 'x' },
      idempotencyKey: 'key-1',
      ifMatch: 3,
    });
    expect(r).toEqual({ data: { ok: 1 }, nextCursor: 'c2', status: 200 });
    expect(calls[0].url).toBe('http://api.test/it4788/v1/spaces/s1/lots/l1?location=chill');
    expect(calls[0].init.method).toBe('PATCH');
    expect(header(calls[0], 'X-App-Version')).toBe('1.0.0');
    expect(header(calls[0], 'Authorization')).toBe('Bearer access-1');
    expect(header(calls[0], 'Content-Type')).toBe('application/json');
    expect(header(calls[0], 'Idempotency-Key')).toBe('key-1');
    expect(header(calls[0], 'If-Match')).toBe('"3"');
    expect(calls[0].init.body).toBe('{"note":"x"}');
  });

  it('báo onOverwritten khi backend trả overwrittenFields khác rỗng, bỏ qua khi rỗng', async () => {
    const a = setup(() => res(200, { code: 1000, data: { id: 'i1', version: 3, overwrittenFields: ['quantity'] } }));
    await a.client.request({ method: 'PATCH', path: '/spaces/s1/shopping-items/i1', body: { quantity: '2' }, ifMatch: 1 });
    expect(a.onOverwritten).toHaveBeenCalledWith(['quantity']);
    const b = setup(() => res(200, { code: 1000, data: { id: 'i1', version: 4, overwrittenFields: [] } }));
    await b.client.request({ method: 'PATCH', path: '/spaces/s1/shopping-items/i1', body: {}, ifMatch: 3 });
    expect(b.onOverwritten).not.toHaveBeenCalled();
  });

  it('không gửi Authorization cho route công khai', async () => {
    const { client, calls } = setup(() => res(200, { code: 1000, data: session(9) }), null);
    await client.request({ method: 'POST', path: '/auth/login', body: { email: 'a@b.c', password: 'x' }, auth: false });
    expect(header(calls[0], 'Authorization')).toBeUndefined();
  });

  it('chuyển lỗi backend thành ApiError có code, traceId, current', async () => {
    const { client } = setup(() =>
      res(409, { code: 4002, message: 'Không đủ tồn', traceId: 'a'.repeat(32), current: [] }, { 'Retry-After': '5' }),
    );
    const err = await client.get('/spaces/s1/meals').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ kind: 'http', status: 409, code: 4002, traceId: 'a'.repeat(32), retryAfter: '5' });
    expect(err.current).toEqual([]);
    expect(err.isConflict).toBe(true);
  });

  it('báo mất kết nối khi fetch ném lỗi', async () => {
    const { client } = setup(() => {
      throw new TypeError('Network request failed');
    });
    const err = await client.get('/me').catch((e) => e);
    expect(err).toMatchObject({ kind: 'network', isOffline: true });
  });

  it('tự gắn Idempotency-Key cho thao tác ghi đã xác thực, không gắn cho GET', async () => {
    const { client, calls } = setup(() => res(200, { code: 1000, data: {} }));
    await client.request({ method: 'PATCH', path: '/me', body: {} });
    await client.get('/me');
    expect(header(calls[0], 'Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/);
    expect(header(calls[1], 'Idempotency-Key')).toBeUndefined();
  });

  it('refresh khi 401 rồi thử lại với cùng Idempotency-Key', async () => {
    const { client, calls, tokens } = setup(({ url, init }) => {
      if (url.endsWith('/auth/refresh')) return res(200, { code: 1000, data: session(2) });
      const auth = (init.headers as Record<string, string>).Authorization;
      return auth === 'Bearer access-2' ? res(200, { code: 1000, data: 'ok' }) : res(401, { code: 3001, message: 'hết hạn' });
    });
    const r = await client.request({ method: 'POST', path: '/spaces/s1/shopping-lists', body: {}, idempotencyKey: 'k' });
    expect(r.data).toBe('ok');
    expect(tokens.current?.refreshToken).toBe('refresh-2');
    expect(calls.map((c) => c.url.split('/v1')[1])).toEqual(['/spaces/s1/shopping-lists', '/auth/refresh', '/spaces/s1/shopping-lists']);
    expect(JSON.parse(calls[1].init.body as string)).toEqual({
      refreshToken: 'refresh-1',
      deviceId: '11111111-1111-4111-8111-111111111111',
    });
    expect(header(calls[2], 'Idempotency-Key')).toBe('k');
  });

  it('chỉ refresh một lần khi nhiều request cùng nhận 401', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const { client, calls } = setup(async ({ url, init }) => {
      if (url.endsWith('/auth/refresh')) {
        await gate;
        return res(200, { code: 1000, data: session(2) });
      }
      const auth = (init.headers as Record<string, string>).Authorization;
      return auth === 'Bearer access-2' ? res(200, { code: 1000, data: url }) : res(401, { code: 3001, message: 'x' });
    });
    const all = Promise.all([client.get('/a'), client.get('/b'), client.get('/c')]);
    await new Promise((r) => setTimeout(r, 0));
    release();
    const results = await all;
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(calls.filter((c) => c.url.endsWith('/auth/refresh'))).toHaveLength(1);
  });

  it('xóa phiên và báo hết phiên khi refresh bị từ chối', async () => {
    const { client, tokens, onSessionExpired } = setup(({ url }) =>
      url.endsWith('/auth/refresh') ? res(401, { code: 3001, message: 'Phiên không hợp lệ' }) : res(401, { code: 3001, message: 'x' }),
    );
    const err = await client.get('/me').catch((e) => e);
    expect(err).toMatchObject({ status: 401, code: 3001 });
    expect(tokens.current).toBeNull();
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });
});

describe('systemRoleFromToken', () => {
  const token = (payload: object) =>
    `h.${btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.s`;

  it('nhận diện quản trị viên từ claim role', () => {
    expect(systemRoleFromToken(token({ sub: 'u', role: 'admin' }))).toBe('admin');
    expect(systemRoleFromToken(token({ sub: 'u', role: 'user' }))).toBe('user');
  });

  it('mặc định là người dùng khi token hỏng', () => {
    expect(systemRoleFromToken('not-a-jwt')).toBe('user');
  });
});
