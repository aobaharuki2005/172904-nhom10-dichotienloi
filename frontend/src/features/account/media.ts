import { api, isApiError, newIdempotencyKey, type Schemas } from '@/api';

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_TYPES = ['image/png', 'image/jpeg'] as const;
export const AVATAR_ERROR = 'Ảnh đại diện không hợp lệ: chọn ảnh PNG hoặc JPEG, tối đa 5 MB.';

export type PickedImage = { uri: string; mimeType?: string | null; fileSize?: number | null };

/** Kiểm tra ảnh phía máy khách (E02); trả về câu lỗi hoặc null. */
export function validateAvatar(image: PickedImage): string | null {
  if (!image.mimeType || !(AVATAR_TYPES as readonly string[]).includes(image.mimeType)) return AVATAR_ERROR;
  if (image.fileSize != null && (image.fileSize <= 0 || image.fileSize > AVATAR_MAX_BYTES)) return AVATAR_ERROR;
  return null;
}

/** Y03 xin URL, tải ảnh lên bằng URL đã ký, Y04 xác nhận; trả về objectId để gán vào hồ sơ. */
export async function uploadAvatar(userId: string, image: PickedImage, purpose: 'avatar' | 'space' | 'recipe' | 'food' = 'avatar'): Promise<string> {
  const blob = await (await fetch(image.uri)).blob();
  const contentType = image.mimeType as 'image/png' | 'image/jpeg';
  const grant = (
    await api.request<Schemas['MediaGrant']>({
      method: 'POST',
      path: '/media/upload-urls',
      body: { purpose, targetId: userId, contentType, size: blob.size },
      idempotencyKey: newIdempotencyKey(),
    })
  ).data;
  const put = await fetch(grant.uploadUrl, { method: 'PUT', headers: grant.headers, body: blob });
  if (!put.ok) throw new Error('upload failed');
  await api.request({ method: 'POST', path: `/media/${grant.objectId}/complete`, idempotencyKey: newIdempotencyKey() });
  return grant.objectId;
}

/** Backend từ chối ảnh ở Y03/Y04 bằng 400 (mã 2002) với câu riêng; app luôn hiện chữ E02. */
export function isRejectedImage(error: unknown): boolean {
  return isApiError(error) && error.status === 400;
}

export async function getMediaUrl(objectId: string): Promise<string> {
  return (await api.get<Schemas['Download']>(`/media/${objectId}`)).data.downloadUrl;
}
