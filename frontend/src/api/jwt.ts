export type SystemRole = 'user' | 'admin';

function base64UrlDecode(input: string): string {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Đọc claim `role` trong access token; API không trả vai trò hệ thống ở Session/Profile. */
export function systemRoleFromToken(accessToken: string): SystemRole {
  try {
    const payload = JSON.parse(base64UrlDecode(accessToken.split('.')[1] ?? ''));
    return payload?.role === 'admin' ? 'admin' : 'user';
  } catch {
    return 'user';
  }
}
