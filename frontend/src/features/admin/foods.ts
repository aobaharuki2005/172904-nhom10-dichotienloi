import { LOCATIONS, LOCATION_LABEL, type StorageLocation } from '@/features/fridge/status';
import type { Tone } from '@/theme/colors';

import type { AdminCategory, AdminFood, AdminUnit } from './admin';
import { msg02, validateName } from './catalog';

export type FoodTab = 'all' | 'pending' | 'inactive';

export const FOOD_TABS: { key: FoodTab; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'inactive', label: 'Ngừng sử dụng' },
];

export function foodTabCounts(foods: AdminFood[]): Record<FoodTab, number> {
  return {
    all: foods.length,
    pending: foods.filter((f) => f.status === 'pending_review').length,
    inactive: foods.filter((f) => f.status === 'inactive').length,
  };
}

/** Lọc theo tab và từ khóa (không phân biệt hoa thường); chờ duyệt đứng trước, sau đó theo tên. */
export function filterFoods(foods: AdminFood[], tab: FoodTab, q: string): AdminFood[] {
  const term = q.trim().toLocaleLowerCase('vi');
  return foods
    .filter((f) => (tab === 'all' ? true : tab === 'pending' ? f.status === 'pending_review' : f.status === 'inactive'))
    .filter((f) => !term || f.name.toLocaleLowerCase('vi').includes(term))
    .sort((a, b) => Number(b.status === 'pending_review') - Number(a.status === 'pending_review') || a.name.localeCompare(b.name, 'vi'));
}

export function foodChip(status: AdminFood['status']): { label: string; tone: Tone } {
  if (status === 'pending_review') return { label: 'Chờ duyệt', tone: 'amber' };
  if (status === 'inactive') return { label: 'Ngừng sử dụng', tone: 'gray' };
  return { label: 'Đang dùng', tone: 'green' };
}

export function locationLabel(loc: string | undefined): string {
  return LOCATION_LABEL[loc as StorageLocation] ?? '';
}

/** Dòng phụ: "Rau củ · Ngăn rau củ · kg" (thêm "Riêng của nhóm" khi chưa là thực phẩm dùng chung). */
export function foodSubtitle(food: AdminFood, categories: AdminCategory[], units: AdminUnit[]): string {
  const parts = [
    categories.find((c) => c.id === food.category_id)?.name,
    locationLabel(food.default_location),
    units.find((u) => u.id === food.default_unit_id)?.name,
    food.scope === 'space' ? 'Riêng của nhóm' : undefined,
  ];
  return parts.filter(Boolean).join(' · ');
}

export { LOCATIONS, LOCATION_LABEL };

export interface FoodForm {
  name: string;
  categoryId: string;
  unitId: string;
  location: StorageLocation;
  /** Hạn dùng gợi ý (ngày) tại vị trí mặc định; chỉ dùng khi thêm mới. */
  shelfDays: string;
}

export interface FoodErrors {
  name?: string;
  categoryId?: string;
  unitId?: string;
  shelfDays?: string;
}

const REQUIRED = 'Vui lòng nhập đầy đủ các trường bắt buộc.';

export function validateFood(f: FoodForm): FoodErrors {
  const e: FoodErrors = {};
  const nameError = validateName('Tên thực phẩm', f.name);
  if (nameError) e.name = nameError;
  if (!f.categoryId) e.categoryId = REQUIRED;
  if (!f.unitId) e.unitId = REQUIRED;
  const days = f.shelfDays.trim();
  if (days && !(/^\d{1,4}$/.test(days) && Number(days) >= 1 && Number(days) <= 3650)) {
    e.shelfDays = msg02('Hạn dùng gợi ý', 'số ngày từ 1 đến 3650');
  }
  return e;
}

export function hasFoodErrors(e: FoodErrors): boolean {
  return Object.keys(e).length > 0;
}

/** Thân POST/PUT thực phẩm; hạn dùng gợi ý chỉ gửi khi nhập (PUT không có thì máy chủ giữ nguyên). */
export function foodBody(f: FoodForm, status?: 'active' | 'inactive') {
  const days = f.shelfDays.trim();
  return {
    name: f.name.trim(),
    categoryId: f.categoryId,
    defaultUnitId: f.unitId,
    defaultLocation: f.location,
    ...(status ? { status } : {}),
    ...(days ? { shelfLives: { [f.location]: Number(days) } } : {}),
  };
}

/** Thực phẩm dùng chung đang dùng, làm đích khi gộp thực phẩm riêng (D11). */
export function mergeTargets(foods: AdminFood[], excludeId: string, q: string): AdminFood[] {
  return filterFoods(foods.filter((f) => f.scope === 'global' && f.status === 'active' && f.id !== excludeId), 'all', q);
}
