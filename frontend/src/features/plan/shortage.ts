import { isApiError } from '@/api';
import { formatDate, formatQuantity, parseDate, parseQuantity } from '@/features/shared/format';
import { SHOPPING_MSG, type ShoppingListSummary } from '@/features/shopping/shopping';
import { MSG16 } from '@/features/shared/messages';

import { dayLabel, MEAL_HORIZON_DAYS, MEAL_MSG, type PlanShoppingLine } from './plan';

export interface ProposalLine {
  foodId: string;
  unitId: string;
  name: string;
  /** Lượng đang sửa, chữ người dùng nhập (kiểu Việt Nam: 0,5). */
  quantity: string;
  checked: boolean;
  /** "Dùng cho: Cá kho · T3 09/12". */
  usedFor: string;
  neededBy: string;
}

interface PreviewLike {
  foodId: string;
  name: string;
  shortQty: number;
  unitId: string;
  neededBy: string;
  meals: { name: string; mealDate: string }[];
}

/** "Dùng cho: Cá kho · T3 09/12, Rau xào · T4 10/12". */
export function usedForText(meals: { name: string; mealDate: string }[]): string {
  return `Dùng cho: ${meals.map((m) => `${m.name} · ${dayLabel(m.mealDate)}`).join(', ')}`;
}

/** Dòng đề xuất từ xem trước S15: chọn sẵn, xếp theo ngày cần dùng rồi tên. */
export function proposalLines(lines: PreviewLike[]): ProposalLine[] {
  return [...lines]
    .sort((a, b) => (a.neededBy === b.neededBy ? a.name.localeCompare(b.name, 'vi') : a.neededBy < b.neededBy ? -1 : 1))
    .map((l) => ({ foodId: l.foodId, unitId: l.unitId, name: l.name, quantity: formatQuantity(Math.ceil(l.shortQty * 100 - 1e-9) / 100), checked: true, usedFor: usedForText(l.meals), neededBy: l.neededBy }));
}

/** Ghi chú đầu danh sách (2a): món không gắn công thức bị bỏ qua. */
export function skippedNote(skipped: { name: string; mealDate: string }[] | undefined): string | null {
  if (!skipped || skipped.length === 0) return null;
  return `${skipped.length} món không gắn công thức (${skipped.map((m) => `${m.name} · ${dayLabel(m.mealDate)}`).join(', ')}) đã được bỏ qua.`;
}

/** Lỗi lượng theo từng dòng đã chọn (MSG16); dòng không chọn bỏ qua. */
export function lineErrors(lines: ProposalLine[]): Record<string, string> {
  const out: Record<string, string> = {};
  lines.forEach((l, i) => {
    if (l.checked && !parseQuantity(l.quantity)) out[String(i)] = MSG16;
  });
  return out;
}

export function selectedLines(lines: ProposalLine[]): PlanShoppingLine[] {
  return lines.filter((l) => l.checked).map((l) => ({ foodId: l.foodId, unitId: l.unitId, quantity: parseQuantity(l.quantity)! }));
}

/** Danh sách chưa hoàn tất có ngày dự kiến mua trong khoảng (E02). */
export function listsInRange(lists: ShoppingListSummary[], from: string, to: string): ShoppingListSummary[] {
  return lists.filter((l) => l.status !== 'completed' && l.plannedDate >= from && l.plannedDate <= to).sort((a, b) => (a.plannedDate < b.plannedDate ? -1 : 1));
}

/** Danh sách đích mặc định của công thức (B2): chưa hoàn tất, ngày dự kiến mua gần hôm nay nhất. */
export function nearestOpenList(lists: ShoppingListSummary[], today: string): ShoppingListSummary | undefined {
  const dist = (l: ShoppingListSummary) => Math.abs(Date.parse(`${l.plannedDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`));
  return lists.filter((l) => l.status !== 'completed').sort((a, b) => dist(a) - dist(b))[0];
}

/** Nhãn danh sách trong bộ chọn: "Chợ đầu tuần · Hôm nay" hoặc "13/12/2025". */
export function listChoiceLabel(l: ShoppingListSummary, today: string): string {
  return `${l.name} · ${l.plannedDate === today ? 'Hôm nay' : formatDate(l.plannedDate)}`;
}

/** Tên danh sách mới từ lịch: "Mua cho tuần 08/12 – 14/12" hoặc "Mua cho ngày 08/12". */
export function planListName(from: string, to: string): string {
  const dm = (d: string) => formatDate(d).slice(0, 5);
  return from === to ? `Mua cho ngày ${dm(from)}` : `Mua cho tuần ${dm(from)} – ${dm(to)}`;
}

/** Kiểm tra khoảng ngày nhập ở A1; trả lỗi theo ô. */
export function validateRange(fromText: string, toText: string, today: string): { from?: string; to?: string; range?: { from: string; to: string } } {
  const from = parseDate(fromText);
  const to = parseDate(toText);
  const e: { from?: string; to?: string } = {};
  if (!from) e.from = 'Ngày không hợp lệ: nhập theo dd/MM/yyyy.';
  if (!to) e.to = 'Ngày không hợp lệ: nhập theo dd/MM/yyyy.';
  if (from && to) {
    if (to < from) e.to = 'Ngày kết thúc không được trước ngày bắt đầu.';
    else if (from < today || to < today || to > addHorizon(today)) e.to = MEAL_MSG.window(MEAL_HORIZON_DAYS);
  }
  if (e.from || e.to) return e;
  return { range: { from: from!, to: to! } };
}

function addHorizon(today: string): string {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + MEAL_HORIZON_DAYS);
  return d.toISOString().slice(0, 10);
}

/** Danh sách đích đã bị hoàn tất ở thiết bị khác: backend trả 422 mã 4004 "BR08…" thay vì 409; coi như xung đột (MSG35). */
export function isListCompleted(e: unknown): boolean {
  return isApiError(e) && e.code === 4004 && e.message.startsWith('BR08');
}

export const SHORTAGE_MSG = {
  /** MSG15. */
  enough: 'Tủ lạnh đã có đủ nguyên liệu cho các bữa ăn đã chọn.',
  saved: SHOPPING_MSG.saved,
  conflictTitle: 'Dữ liệu đã thay đổi',
  reselect: 'Chọn lại danh sách',
  mergeNote: 'Mặt hàng trùng sẽ được cộng dồn (BR09).',
  noOpenLists: 'Chưa có danh sách nào chưa hoàn tất.',
} as const;
