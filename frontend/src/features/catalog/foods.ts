import { api, type Schemas } from '@/api';

export type FoodEntry = Schemas['SearchFood'];
export type FoodDirectory = Record<string, FoodEntry>;

const MAX_PAGES = 10;

/**
 * Danh bạ thực phẩm của không gian (id → tên, đơn vị, vị trí mặc định, hạn gợi ý) từ Q01 tìm kiếm không từ khóa.
 * Cần vì API công thức và lịch chỉ trả `foodId` của nguyên liệu, không trả tên.
 */
export async function fetchFoodDirectory(spaceId: string): Promise<FoodDirectory> {
  const dir: FoodDirectory = {};
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const r = await api.get<{ items: Schemas['Search']['items'] }>(`/spaces/${spaceId}/search`, { limit: 100, ...(cursor ? { cursor } : {}) });
    for (const item of r.data.items) if (item.type === 'food') dir[item.id] = item;
    cursor = r.nextCursor || undefined;
    if (!cursor) break;
  }
  return dir;
}

export function foodNameOf(dir: FoodDirectory | undefined, foodId: string): string {
  return dir?.[foodId]?.name ?? '';
}
