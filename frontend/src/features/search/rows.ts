import type { Catalog } from '@/features/catalog/queries';
import { formatLotQuantity, formatLotsTotal, groupSubtitle, lotSubtitle } from '@/features/fridge/fridge';
import type { ExpiryState } from '@/features/fridge/status';

import { lotExpiryState, type SearchFilter, type SearchFood, type SearchLot } from './search';

export interface LotRow {
  key: string;
  foodId: string;
  name: string;
  dimension: string;
  quantity: string;
  state: ExpiryState;
  subtitle: string;
}

/** Lọc theo vị trí hoặc trạng thái thì hiện từng lô (hi-fi 04); còn lại gộp các lô cùng thực phẩm thành một dòng (hi-fi 02). */
export function groupsLots(filter: SearchFilter): boolean {
  return filter.locations.length === 0 && filter.states.length === 0;
}

export function buildLotRows(lots: SearchLot[], catalog: Catalog | undefined, today: string, threshold: number, grouped: boolean): LotRow[] {
  const dimensionOf = (unitId: string) => catalog?.units.find((u) => u.id === unitId)?.dimension ?? '';
  if (!grouped) {
    return lots.map((l) => ({
      key: l.id,
      foodId: l.foodId,
      name: l.name,
      dimension: dimensionOf(l.unitId),
      quantity: formatLotQuantity({ remainingQuantity: Number(l.quantity), unitId: l.unitId }, catalog),
      state: lotExpiryState(l.expiresOn, today, threshold),
      subtitle: lotSubtitle(l, today),
    }));
  }
  const byFood = new Map<string, SearchLot[]>();
  for (const l of lots) byFood.set(l.foodId, [...(byFood.get(l.foodId) ?? []), l]);
  return [...byFood.entries()].map(([foodId, group]) => {
    const sorted = [...group].sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
    const nearest = sorted[0];
    return {
      key: foodId,
      foodId,
      name: nearest.name,
      dimension: dimensionOf(nearest.unitId),
      quantity: formatLotsTotal(sorted.map((l) => ({ remainingQuantity: Number(l.quantity), unitId: l.unitId })), catalog),
      state: lotExpiryState(nearest.expiresOn, today, threshold),
      subtitle: groupSubtitle({ lotCount: sorted.length, nearestExpiresOn: nearest.expiresOn }, today),
    };
  });
}

/** Dòng phụ của mục danh mục: "Rau củ · Thêm vào tủ". */
export function foodRowSubtitle(food: SearchFood, catalog: Catalog | undefined): string {
  const category = catalog?.categories.find((c) => c.id === food.categoryId)?.name;
  return category ? `${category} · Thêm vào tủ` : 'Thêm vào tủ';
}

export const SEARCH_TEXT = {
  hint: 'Nhập tên thực phẩm hoặc món ăn để tìm.',
  lots: 'Trong tủ lạnh',
  recipes: 'Công thức',
  foods: 'Danh mục thực phẩm',
} as const;
