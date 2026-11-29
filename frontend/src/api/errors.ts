import type { components } from './schema';

export type StockLevel = components['schemas']['StockLevel'];

export type ApiErrorKind = 'http' | 'network' | 'timeout';

/** Lỗi thống nhất cho mọi request: HTTP có mã nghiệp vụ, mất kết nối (MSG33) hoặc quá thời gian. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number;
  readonly code: number;
  readonly traceId?: string;
  readonly retryAfter?: string;
  readonly current?: StockLevel[];

  constructor(init: {
    kind: ApiErrorKind;
    message: string;
    status?: number;
    code?: number;
    traceId?: string;
    retryAfter?: string;
    current?: StockLevel[];
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.kind = init.kind;
    this.status = init.status ?? 0;
    this.code = init.code ?? 0;
    this.traceId = init.traceId;
    this.retryAfter = init.retryAfter;
    this.current = init.current;
  }

  get isOffline(): boolean {
    return this.kind !== 'http';
  }

  /** Xung đột phiên bản (MSG35) hoặc thiếu tồn khi nấu: cần đọc lại dữ liệu. */
  get isConflict(): boolean {
    return this.status === 409;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}
