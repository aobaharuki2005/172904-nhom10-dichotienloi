import { api, isApiError } from '@/api';
import type { Recipe } from '@/features/recipes/recipes';
import { expiryPhrase } from '@/features/fridge/fridge';
import { formatVnd } from '@/features/shared/format';

import type { MealSlot } from './plan';

export interface SuggestedFood {
  foodId: string;
  name: string;
  /** Backend bỏ trường này khi bằng 0 (hết hạn hôm nay). */
  daysLeft?: number;
}

export interface SuggestedRecipe {
  recipe: Recipe;
  score: number;
  r: number;
  e: number;
  f: number;
  missing: SuggestedFood[];
  expiringUsed: SuggestedFood[];
}

export type SuggestionFallback = 'none' | 'empty_pantry' | 'below_threshold';

export interface Suggestions {
  items: SuggestedRecipe[];
  meta: { fallback: SuggestionFallback; theta: number };
}

export interface SuggestionParams {
  date?: string;
  mealSlot?: MealSlot;
  servings?: number;
  limit?: number;
}

export const SUGGEST_MSG = {
  /** MSG31. */
  noMatch: 'Chưa có món nào phù hợp với thực phẩm hiện có. Dưới đây là các món gần đủ nguyên liệu nhất.',
  /** Chữ giao diện (UC18 · E01b), không gắn MSG. */
  emptyPantry: 'Tủ lạnh đang trống. Thêm thực phẩm để nhận gợi ý phù hợp hơn.',
  /** Chữ giao diện: backend trả 400 mã 2002 khi khẩu phần làm lượng nguyên liệu không biểu diễn chính xác được. */
  servingsUnsupported: 'Số khẩu phần này không tính được chính xác cho một số công thức. Hãy chọn số khẩu phần khác.',
} as const;

/** Gợi ý món từ thực phẩm sẵn có (M05); máy chủ lưu đệm 10 phút hoặc đến khi tồn kho đổi. */
export async function fetchSuggestions(spaceId: string, params: SuggestionParams = {}): Promise<Suggestions> {
  const query: Record<string, string | number> = {};
  if (params.date) query.date = params.date;
  if (params.mealSlot) query.mealSlot = params.mealSlot;
  if (params.servings) query.servings = params.servings;
  if (params.limit) query.limit = params.limit;
  return (await api.get<Suggestions>(`/spaces/${spaceId}/recipe-suggestions`, query)).data;
}

export function distinctSuggestedRecipes(items: SuggestedRecipe[]): SuggestedRecipe[] {
  const names = new Set<string>();
  return items.filter(({ recipe }) => {
    const name = recipe.name.trim().normalize('NFC').toLocaleLowerCase('vi');
    if (names.has(name)) return false;
    names.add(name);
    return true;
  });
}

/** Nhánh hiển thị: thường, tủ trống (E01) hoặc không món nào đạt ngưỡng (E02, MSG31). */
export function suggestionMode(s: Pick<Suggestions, 'items' | 'meta'>): 'normal' | 'emptyPantry' | 'belowThreshold' {
  if (s.meta.fallback === 'empty_pantry') return 'emptyPantry';
  if (s.meta.fallback === 'below_threshold') return 'belowThreshold';
  return 'normal';
}

/** "Đủ nguyên liệu" hoặc "Thiếu k nguyên liệu". */
export function suggestionLabel(item: Pick<SuggestedRecipe, 'missing'>): string {
  return item.missing.length === 0 ? 'Đủ nguyên liệu' : `Thiếu ${item.missing.length} nguyên liệu`;
}

/** Dòng phụ: "30 phút · Dùng cá lóc, dứa, cà chua" (không gạch phần "Dùng" khi món không dùng thực phẩm sắp hết hạn). */
export function suggestionMeta(item: Pick<SuggestedRecipe, 'recipe' | 'expiringUsed'>): string {
  const parts: string[] = [];
  if (item.recipe.cookMinutes > 0) parts.push(`${item.recipe.cookMinutes} phút`);
  if (item.expiringUsed.length > 0) parts.push(`Dùng ${item.expiringUsed.map((f) => f.name.toLowerCase()).join(', ')}`);
  return parts.join(' · ');
}

/** Chip hổ phách của thực phẩm sắp hết hạn: "Cá lóc · Còn 1 ngày" (0 ngày: "Hết hạn hôm nay"). */
export function expiringChip(f: SuggestedFood): string {
  const phrase = expiryPhrase(f.daysLeft ?? 0);
  return `${f.name} · ${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`;
}

/** Tên các nguyên liệu còn thiếu: "Thiếu 1 nguyên liệu: Cà chua" ở màn MSG31. */
export function missingLabel(item: Pick<SuggestedRecipe, 'missing'>): string {
  const base = suggestionLabel(item);
  return item.missing.length === 1 ? `${base}: ${item.missing[0].name}` : base;
}

/** Giới hạn ký tự backend chấp nhận cho yêu cầu AI. */
export const AI_PREFERENCE_LIMIT = 300;

/** Ngân sách mỗi phần gợi ý sẵn (VND); 0 là không giới hạn. */
export const AI_BUDGET_OPTIONS = [
  { value: 0, label: 'Không giới hạn' },
  { value: 30000, label: '30.000 ₫' },
  { value: 50000, label: '50.000 ₫' },
  { value: 80000, label: '80.000 ₫' },
  { value: 100000, label: '100.000 ₫' },
] as const;

export interface CostSummary {
  perServing: number;
  pricedLines: number;
  totalLines: number;
}

export interface BudgetStatus {
  label: string;
  tone: 'green' | 'gray' | 'amber';
}

/** Dòng chi phí tham khảo ngắn gọn cho thẻ món; nêu rõ số nguyên liệu đã có giá khi chỉ tính được một phần. */
export function referenceCostLabel(cost: CostSummary): string {
  const partial = cost.pricedLines < cost.totalLines ? ` · ${cost.pricedLines}/${cost.totalLines} nguyên liệu có giá` : '';
  return `Chi phí tham khảo: ${formatVnd(cost.perServing)}/phần${partial}`;
}

/**
 * So chi phí tham khảo mỗi phần với ngân sách đã chọn. Trả null khi không chọn ngân sách
 * hoặc chưa có ước tính. Khi thiếu giá ở một phần nguyên liệu, không khẳng định chắc chắn
 * là trong/vượt ngân sách.
 */
export function budgetStatus(cost: CostSummary | undefined, budget: number | undefined): BudgetStatus | null {
  if (!cost || !budget || budget <= 0) return null;
  const partial = cost.pricedLines < cost.totalLines;
  if (cost.perServing <= budget) {
    return partial
      ? { tone: 'gray', label: `Trong ngân sách theo ${cost.pricedLines}/${cost.totalLines} nguyên liệu có giá` }
      : { tone: 'green', label: `Trong ngân sách ${formatVnd(budget)}/phần` };
  }
  return {
    tone: 'amber',
    label: partial
      ? `Có thể vượt ngân sách (${cost.pricedLines}/${cost.totalLines} nguyên liệu có giá)`
      : `Vượt ngân sách khoảng ${formatVnd(cost.perServing - budget)}/phần`,
  };
}

/** Lỗi khẩu phần không tính được chính xác (400 mã 2002) để báo chữ riêng thay vì lỗi chung. */
export function isServingsUnsupported(e: unknown): boolean {
  return isApiError(e) && e.status === 400 && e.code === 2002;
}
