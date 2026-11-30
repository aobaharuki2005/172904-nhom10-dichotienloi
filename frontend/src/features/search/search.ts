import { api, type Schemas } from '@/api';
import { diffDays } from '@/features/shared/format';
import { filterCount, filterQuery, type PantryFilter } from '@/features/fridge/fridge';
import type { ExpiryState } from '@/features/fridge/status';

export type SearchFood = Schemas['SearchFood'];
export type SearchRecipe = Schemas['SearchRecipe'];
export type SearchLot = Schemas['SearchLot'];
export type SearchItem = SearchFood | SearchRecipe | SearchLot;
export type SearchFilter = PantryFilter;
export type SearchType = SearchItem['type'];

export const PAGE_SIZE = 100;
export const MAX_QUERY_LENGTH = 100;

export interface SearchPage {
  items: SearchItem[];
  /** Số kết quả theo loại trên toàn bộ tập khớp (không chỉ trang đang tải). */
  counts: Record<SearchType, number>;
  filterFacets: Schemas['SearchPage']['filterFacets'];
  nextCursor?: string;
}

export interface SearchGroups {
  lots: SearchLot[];
  recipes: SearchRecipe[];
  foods: SearchFood[];
}

export function normalizeQuery(q: string): string {
  return q.trim().slice(0, MAX_QUERY_LENGTH);
}

/** Chỉ gọi Q01 khi có từ khóa hoặc bộ lọc; ô tìm trống không có bộ lọc thì không có kết quả. */
export function hasCriteria(q: string, filter: SearchFilter): boolean {
  return normalizeQuery(q).length > 0 || filterCount(filter) > 0;
}

export async function fetchSearchPage(spaceId: string, q: string, filter: SearchFilter, cursor?: string): Promise<SearchPage> {
  const term = normalizeQuery(q);
  const r = await api.get<Schemas['SearchPage']>(`/spaces/${spaceId}/search`, {
    ...(term ? { q: term } : {}),
    ...filterQuery(filter),
    limit: PAGE_SIZE,
    ...(cursor ? { cursor } : {}),
  });
  const f = r.data.facets ?? {};
  return {
    items: r.data.items,
    counts: { lot: f.lot ?? 0, recipe: f.recipe ?? 0, food: f.food ?? 0 },
    filterFacets: r.data.filterFacets,
    nextCursor: r.nextCursor || undefined,
  };
}

/** Gom kết quả theo ba nhóm hiển thị, giữ thứ tự backend (theo tên). */
export function groupResults(items: SearchItem[]): SearchGroups {
  const groups: SearchGroups = { lots: [], recipes: [], foods: [] };
  for (const item of items) {
    if (item.type === 'lot') groups.lots.push(item);
    else if (item.type === 'recipe') groups.recipes.push(item);
    else groups.foods.push(item);
  }
  return groups;
}

/** Ghép các trang đã tải; bỏ trùng theo (loại, id) phòng khi dữ liệu đổi giữa hai lần tải. */
export function mergePages(pages: SearchPage[]): SearchItem[] {
  const seen = new Set<string>();
  const out: SearchItem[] = [];
  for (const page of pages) {
    for (const item of page.items) {
      const key = `${item.type}:${item.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

/** Trạng thái hạn dùng của lô theo BR12: quá hạn, sắp hết hạn khi còn không quá N ngày, còn lại là còn hạn. */
export function lotExpiryState(expiresOn: string, today: string, thresholdDays: number): Exclude<ExpiryState, ''> {
  const days = diffDays(today, expiresOn);
  if (days < 0) return 'expired';
  return days <= thresholdDays ? 'expiring' : 'fresh';
}

/** Bật hoặc bỏ một giá trị trong nhóm lọc (chọn nhiều trong một nhóm là "hoặc"; các nhóm khác nhau là "và", do backend áp dụng). */
export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function removeFilterValue(filter: SearchFilter, group: keyof SearchFilter, value: string): SearchFilter {
  return { ...filter, [group]: (filter[group] as string[]).filter((v) => v !== value) } as SearchFilter;
}

export interface FilterTag {
  group: keyof SearchFilter;
  value: string;
}

/** Thẻ bộ lọc đang áp dụng theo thứ tự loại, vị trí, trạng thái (hi-fi 04). */
export function activeFilterTags(filter: SearchFilter): FilterTag[] {
  return [
    ...filter.categoryIds.map((value) => ({ group: 'categoryIds' as const, value })),
    ...filter.locations.map((value) => ({ group: 'locations' as const, value })),
    ...filter.states.map((value) => ({ group: 'states' as const, value })),
  ];
}
