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

// ---- UC23: ghi danh mục dùng chung ----

export type AdminFood = Schemas['AdminFood'];
export type FoodInput = Schemas['FoodInput'];
export type UnitDimension = AdminUnit['dimension'];

export interface UnitInput {
  name: string;
  dimension: UnitDimension;
  /** Hệ số dương, tối đa bốn chữ số thập phân. */
  factorToBase: number | string;
  isBase?: boolean;
  active?: boolean;
}

/** D05: thêm loại mặt hàng (tên trùng không phân biệt hoa thường → 409 mã 4003). */
export async function createAdminCategory(name: string): Promise<string> {
  const r = await api.request<{ id: string }>({ method: 'POST', path: '/admin/food-categories', body: { name }, idempotencyKey: newIdempotencyKey() });
  return r.data.id;
}

/** D05: sửa tên hoặc chuyển Ngừng sử dụng/Đang dùng (không cần If-Match). */
export async function updateAdminCategory(id: string, input: { name: string; active: boolean }): Promise<void> {
  await api.request({ method: 'PUT', path: `/admin/food-categories/${id}`, body: input, idempotencyKey: newIdempotencyKey() });
}

/** D05: xóa; loại đang được tham chiếu → 422 mã 4004 (MSG22, chỉ ngừng sử dụng). */
export async function deleteAdminCategory(id: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/admin/food-categories/${id}`, idempotencyKey: newIdempotencyKey() });
}

/** D06: thêm đơn vị đo. */
export async function createAdminUnit(input: UnitInput): Promise<string> {
  const r = await api.request<{ id: string }>({ method: 'POST', path: '/admin/units', body: input, idempotencyKey: newIdempotencyKey() });
  return r.data.id;
}

export async function updateAdminUnit(id: string, input: UnitInput): Promise<void> {
  await api.request({ method: 'PUT', path: `/admin/units/${id}`, body: input, idempotencyKey: newIdempotencyKey() });
}

export async function deleteAdminUnit(id: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/admin/units/${id}`, idempotencyKey: newIdempotencyKey() });
}

/** D03: thực phẩm dùng chung và thực phẩm riêng của nhóm (kể cả chờ duyệt). */
export function fetchAdminFoods(): Promise<AdminFood[]> {
  return fetchAllPages<AdminFood>('/admin/foods');
}

export async function createAdminFood(input: FoodInput): Promise<string> {
  const r = await api.request<{ id: string }>({ method: 'POST', path: '/admin/foods', body: input, idempotencyKey: newIdempotencyKey() });
  return r.data.id;
}

export async function updateAdminFood(id: string, input: FoodInput, version: number): Promise<void> {
  await api.request({ method: 'PUT', path: `/admin/foods/${id}`, body: input, ifMatch: version, idempotencyKey: newIdempotencyKey() });
}

/** D03: xóa mềm (chuyển Ngừng sử dụng khi đã được tham chiếu). */
export async function deleteAdminFood(id: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/admin/foods/${id}`, idempotencyKey: newIdempotencyKey() });
}

/** D11: duyệt hoặc gộp thực phẩm riêng của nhóm vào thực phẩm dùng chung. */
export async function reviewAdminFood(id: string, action: 'approve' | 'merge', targetFoodId?: string): Promise<void> {
  await api.request({ method: 'POST', path: `/admin/foods/${id}/review`, body: { action, targetFoodId }, idempotencyKey: newIdempotencyKey() });
}

export type AdminTemplate = Schemas['Recipe'];
export type TemplateInput = Schemas['TemplateInput'];

/** D07: công thức mẫu (mọi trạng thái nháp, công bố, ẩn). */
export function fetchAdminTemplates(): Promise<AdminTemplate[]> {
  return fetchAllPages<AdminTemplate>('/admin/recipe-templates');
}

export async function createAdminTemplate(input: TemplateInput): Promise<AdminTemplate> {
  const r = await api.request<AdminTemplate>({ method: 'POST', path: '/admin/recipe-templates', body: input, idempotencyKey: newIdempotencyKey() });
  return r.data;
}

export async function updateAdminTemplate(id: string, input: TemplateInput, version: number): Promise<AdminTemplate> {
  const r = await api.request<AdminTemplate>({ method: 'PUT', path: `/admin/recipe-templates/${id}`, body: input, ifMatch: version, idempotencyKey: newIdempotencyKey() });
  return r.data;
}

export async function deleteAdminTemplate(id: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/admin/recipe-templates/${id}`, idempotencyKey: newIdempotencyKey() });
}
