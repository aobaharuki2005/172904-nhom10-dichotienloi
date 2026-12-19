import * as SecureStore from 'expo-secure-store';

/** Tên hồ sơ và không gian đã biết gần nhất, dùng khi mở app lúc mất mạng. */
export interface HeaderCache {
  fullName?: string;
  spaceName?: string;
}

const key = (userId: string) => `dicho.header.${userId}`;
let writes: Promise<unknown> = Promise.resolve();

export async function getHeaderCache(userId: string): Promise<HeaderCache | null> {
  try {
    const raw = await SecureStore.getItemAsync(key(userId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const data = parsed as Record<string, unknown>;
    return {
      fullName: typeof data.fullName === 'string' ? data.fullName : undefined,
      spaceName: typeof data.spaceName === 'string' ? data.spaceName : undefined,
    };
  } catch {
    return null;
  }
}

/** Ghi bổ sung tên đã biết; xếp hàng để hai lần ghi liên tiếp không đè mất nhau. */
export function rememberHeader(userId: string, patch: HeaderCache): Promise<void> {
  const run = writes.then(async () => {
    const current = (await getHeaderCache(userId)) ?? {};
    const next: HeaderCache = {
      fullName: patch.fullName || current.fullName,
      spaceName: patch.spaceName || current.spaceName,
    };
    if (next.fullName === current.fullName && next.spaceName === current.spaceName) return;
    await SecureStore.setItemAsync(key(userId), JSON.stringify(next));
  }).catch(() => {});
  writes = run;
  return run;
}
