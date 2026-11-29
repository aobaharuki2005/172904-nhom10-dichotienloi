import { randomUUID } from 'expo-crypto';

/** Khóa Idempotency-Key mới cho một thao tác ghi; giữ lại để dùng khi thử lại. */
export function newIdempotencyKey(): string {
  return randomUUID();
}
