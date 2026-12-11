import { newIdempotencyKey } from './ids';
import { ApiError, type StockLevel } from './errors';
import type { components } from './schema';

export type Schemas = components['schemas'];
export type Session = Schemas['Session'];

export const API_PREFIX = '/it4788/v1';
export const APP_VERSION = '1.0.0';
const DEFAULT_TIMEOUT_MS = 15_000;

export interface TokenStore {
  getSession(): Session | null;
  setSession(session: Session): Promise<void> | void;
  clearSession(): Promise<void> | void;
  /** deviceId gắn với lượt cài đặt, giữ nguyên qua đăng xuất. */
  getDeviceId(): string;
}

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Đường dẫn sau tiền tố /it4788/v1, ví dụ `/spaces/${sid}/lots`. */
  path: string;
  query?: Record<string, QueryValue | QueryValue[]>;
  body?: unknown;
  /** Mặc định true; tắt cho A01–A05, A07, A08. */
  auth?: boolean;
  /** Dùng lại cùng khóa khi người dùng thử lại đúng thao tác đó. */
  idempotencyKey?: string;
  ifMatch?: number;
  signal?: AbortSignal;
}

export interface ApiResult<T> {
  data: T;
  nextCursor?: string;
  status: number;
}

export interface ApiClientConfig {
  baseUrl: string;
  tokens: TokenStore;
  fetch?: typeof fetch;
  timeoutMs?: number;
  /** Gọi khi refresh thất bại: phiên không còn hiệu lực, app quay về màn chào. */
  onSessionExpired?: () => void;
  /** Gọi khi thao tác ghi thành công nhưng backend báo đã ghi đè trường người khác vừa đổi. */
  onOverwritten?: (fields: string[]) => void;
}

export interface ApiClient {
  request<T>(opts: RequestOptions): Promise<ApiResult<T>>;
  get<T>(path: string, query?: RequestOptions['query']): Promise<ApiResult<T>>;
}

function buildUrl(baseUrl: string, path: string, query?: RequestOptions['query']): string {
  const url = baseUrl.replace(/\/+$/, '') + API_PREFIX + path;
  if (!query) return url;
  const parts: string[] = [];
  for (const [key, raw] of Object.entries(query)) {
    const values = Array.isArray(raw) ? raw : [raw];
    for (const v of values) {
      if (v === undefined || v === null || v === '') continue;
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
    }
  }
  return parts.length ? `${url}?${parts.join('&')}` : url;
}

async function readJson(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Tạo HTTP client chung theo hợp đồng trong docs/FE-HANDOFF.md. */
export function createApiClient(config: ApiClientConfig): ApiClient {
  const doFetch = config.fetch ?? fetch;
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let refreshing: Promise<boolean> | null = null;

  async function send(opts: RequestOptions, accessToken?: string): Promise<Response> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-App-Version': APP_VERSION,
    };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;
    if (opts.ifMatch !== undefined) headers['If-Match'] = `"${opts.ifMatch}"`;

    const controller = new AbortController();
    const onAbort = () => controller.abort();
    opts.signal?.addEventListener('abort', onAbort);
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      return await doFetch(buildUrl(config.baseUrl, opts.path, opts.query), {
        method: opts.method ?? 'GET',
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: controller.signal,
      });
    } catch (e) {
      if (opts.signal?.aborted) throw e;
      throw new ApiError({
        kind: timedOut ? 'timeout' : 'network',
        message: 'Mất kết nối mạng',
      });
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener('abort', onAbort);
    }
  }

  async function refreshOnce(): Promise<boolean> {
    if (!refreshing) {
      refreshing = (async () => {
        const session = config.tokens.getSession();
        if (!session) return false;
        try {
          const res = await send({
            method: 'POST',
            path: '/auth/refresh',
            body: { refreshToken: session.refreshToken, deviceId: config.tokens.getDeviceId() },
          });
          if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
              await config.tokens.clearSession();
              config.onSessionExpired?.();
            }
            return false;
          }
          const json = await readJson(res);
          await config.tokens.setSession(json.data as Session);
          return true;
        } catch {
          return false;
        }
      })().finally(() => {
        refreshing = null;
      });
    }
    return refreshing;
  }

  async function toResult<T>(res: Response): Promise<ApiResult<T>> {
    const json = await readJson(res);
    if (res.ok) {
      const overwritten = json?.data?.overwrittenFields;
      if (Array.isArray(overwritten) && overwritten.length > 0) config.onOverwritten?.(overwritten as string[]);
      return { data: json?.data as T, nextCursor: json?.meta?.nextCursor, status: res.status };
    }
    throw new ApiError({
      kind: 'http',
      status: res.status,
      code: typeof json?.code === 'number' ? json.code : 0,
      message: json?.message ?? `HTTP ${res.status}`,
      traceId: json?.traceId ?? res.headers.get('X-Trace-ID') ?? undefined,
      retryAfter: res.headers.get('Retry-After') ?? undefined,
      current: json?.current as StockLevel[] | undefined,
    });
  }

  async function request<T>(input: RequestOptions): Promise<ApiResult<T>> {
    // Thao tác ghi đã xác thực luôn mang Idempotency-Key; giữ nguyên khóa khi thử lại sau refresh.
    const opts = input.idempotencyKey || input.auth === false || !input.method || input.method === 'GET' ? input : { ...input, idempotencyKey: newIdempotencyKey() };
    const auth = opts.auth ?? true;
    if (!auth) return toResult<T>(await send(opts));

    if (refreshing) await refreshing;
    const used = config.tokens.getSession()?.accessToken;
    let res = await send(opts, used);
    if (res.status === 401) {
      // Token đã được làm mới bởi request khác thì không refresh thêm lần nữa.
      const renewed = config.tokens.getSession()?.accessToken !== used || (await refreshOnce());
      // Thử lại đúng một lần với cùng Idempotency-Key.
      if (renewed) res = await send(opts, config.tokens.getSession()?.accessToken);
    }
    return toResult<T>(res);
  }

  return {
    request,
    get: (path, query) => request({ path, query }),
  };
}
