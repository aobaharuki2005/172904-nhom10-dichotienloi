import { api, newIdempotencyKey, type Schemas } from '@/api';

export type AdminUser = Schemas['AdminUser'];
export type AdminUserPatch = Schemas['AdminUserPatch'];

export type ConfigKey = Schemas['Config']['key'];
export type ConfigValue = number | string | { r: number; e: number; f: number };
export type ConfigMap = Partial<Record<ConfigKey, ConfigValue>>;

const PAGE_LIMIT = 100;
const MAX_PAGES = 10;

/** Đọc hết các trang (cursor) của một danh sách quản trị; tối đa MAX_PAGES trang. */
export async function fetchAllPages<T>(path: string, query: Record<string, string | undefined> = {}): Promise<T[]> {
  const all: T[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const r = await api.get<{ items: T[] }>(path, { ...query, limit: PAGE_LIMIT, cursor });
    all.push(...r.data.items);
    if (!r.nextCursor) break;
    cursor = r.nextCursor;
  }
  return all;
}

/** D01: danh sách tài khoản (backend chỉ lọc theo `q`; lọc trạng thái làm ở máy khách). */
export function fetchAdminUsers(q?: string): Promise<AdminUser[]> {
  return fetchAllPages<AdminUser>('/admin/users', { q: q?.trim() || undefined });
}

/** D02: khóa, mở khóa hoặc đổi vai trò; `version` gửi làm If-Match. */
export async function patchAdminUser(id: string, patch: AdminUserPatch, version: number): Promise<AdminUser> {
  const r = await api.request<AdminUser>({
    method: 'PATCH',
    path: `/admin/users/${id}`,
    body: patch,
    ifMatch: version,
    idempotencyKey: newIdempotencyKey(),
  });
  return r.data;
}

/** D08: tham số hệ thống dạng bản đồ khóa → giá trị. */
export async function fetchAdminConfigs(): Promise<ConfigMap> {
  const r = await api.get<{ items: { key: ConfigKey; value: ConfigValue }[] }>('/admin/configs');
  const map: ConfigMap = {};
  for (const item of r.data.items) map[item.key] = item.value;
  return map;
}

/** D09: cập nhật nguyên tử một hoặc nhiều tham số. */
export async function putAdminConfigs(values: ConfigMap): Promise<number> {
  const r = await api.request<{ updated: number }>({
    method: 'PUT',
    path: '/admin/configs',
    body: { values },
    idempotencyKey: newIdempotencyKey(),
  });
  return r.data.updated;
}

export interface AdminCategory {
  id: string;
  name: string;
  active: boolean;
}

export interface AdminUnit {
  id: string;
  name: string;
  dimension: 'mass' | 'volume' | 'count';
  factor_to_base: number;
  is_base: boolean;
  active: boolean;
}

/** D05: loại mặt hàng (API chỉ trả tên và trạng thái). */
export function fetchAdminCategories(): Promise<AdminCategory[]> {
  return fetchAllPages<AdminCategory>('/admin/food-categories');
}

/** D06: đơn vị đo (trường snake_case). */
export function fetchAdminUnits(): Promise<AdminUnit[]> {
  return fetchAllPages<AdminUnit>('/admin/units');
}
