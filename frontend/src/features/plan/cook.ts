import { api, newIdempotencyKey } from '@/api';
import type { Catalog } from '@/features/catalog/queries';
import { failureKind } from '@/features/shared/messages';
import { formatQuantity, parseQuantity } from '@/features/shared/format';
import { MSG10, MSG16 } from '@/features/shared/messages';

import type { Meal } from './plan';

export interface PreviewLot {
  lotId: string;
  expiresOn: string;
  /** Theo đơn vị cơ sở (g/ml/cái). */
  quantity: number;
}

export interface CookPreviewLine {
  foodId: string;
  name: string;
  unitId: string;
  dimension: 'mass' | 'volume' | 'count';
  optional: boolean;
  requiredQuantity: number;
  shortQuantity: number;
  deductions: PreviewLot[];
  expiredLots: PreviewLot[];
}

export interface CookPreview {
  meal: Meal;
  servings: number;
  lines: CookPreviewLine[];
}

export interface CookLineInput {
  foodId: string;
  unitId: string;
  /** Số 0 = nguyên liệu lấy ngoài tủ (đã kiểm chứng với backend); lượng dương là chuỗi 2 chữ số thập phân. */
  quantity: string | number;
  lotIds?: string[];
}

export interface CookInput {
  servings?: number;
  skipStock?: boolean;
  lines?: CookLineInput[];
}

export interface CookResult {
  meal: Meal;
  deductions: { foodId: string; lotId: string; unitId: string; dimension: string; quantity: number }[];
  skippedStock: boolean;
  alreadyCooked: boolean;
}

export const COOK_MSG = {
  saved: MSG10,
  quantity: MSG16,
  /** Chữ giao diện (UC19 · E04). */
  alreadyCooked: 'Món này đã được xác nhận nấu – không trừ kho lần nữa.',
  expiredOnly: 'Chỉ còn lô đã hết hạn: không tự trừ, tích chọn nếu vẫn dùng.',
  conflictTitle: 'Dữ liệu đã thay đổi',
  reload: 'Tải lại bảng xem trước',
} as const;

/** Xem trước lượng trừ theo FEFO (M06). Món đã nấu trả 422 mã 4004, món tương lai cũng 422 mã 4004. */
export async function fetchCookPreview(spaceId: string, mealId: string, servings?: number): Promise<CookPreview> {
  return (await api.get<CookPreview>(`/spaces/${spaceId}/meals/${mealId}/cook-preview`, servings ? { servings } : {})).data;
}

/** Xác nhận đã nấu (M06). `If-Match` là `version` của món; gửi lại cùng khóa idempotency khi thử lại. */
export async function cookMeal(spaceId: string, meal: Pick<Meal, 'id' | 'version'>, input: CookInput, idempotencyKey: string = newIdempotencyKey()): Promise<CookResult> {
  return (await api.request<CookResult>({ method: 'POST', path: `/spaces/${spaceId}/meals/${meal.id}/cook`, body: input, ifMatch: meal.version, idempotencyKey })).data;
}

/** Lỗi xem trước/xác nhận: 409 (tồn kho hoặc phiên bản đổi, cả khi thiếu tồn kho) → E03; mất mạng → MSG33. */
export function cookErrorKind(e: unknown): 'conflict' | 'offline' | 'other' {
  const k = failureKind(e);
  return k === 'conflict' ? 'conflict' : k === 'offline' ? 'offline' : 'other';
}

/** Xem trước thất bại vì món đã nấu (422 mã 4004) khi món đáng lẽ nấu được (hôm nay hoặc đã qua): E04. */
export function isAlreadyCookedPreview(e: unknown, meal: Pick<Meal, 'date'>, today: string): boolean {
  const k = failureKind(e);
  return k === 'invalid' && meal.date <= today && (e as { code?: number }).code === 4004;
}

// ---- Nháp bảng xem trước (UC19 · 02) ----

export interface CookDraftLine {
  foodId: string;
  name: string;
  optional: boolean;
  /** Đơn vị cơ sở của backend và đơn vị hiển thị (đơn vị của nguyên liệu trong công thức); 1 đơn vị hiển thị = factor đơn vị cơ sở. */
  baseUnitId: string;
  displayUnitId: string;
  displayUnitName: string;
  factor: number;
  required: number;
  short: number;
  lots: PreviewLot[];
  expiredLots: PreviewLot[];
  /** Lượng thực dùng đang sửa, theo đơn vị hiển thị (chữ kiểu Việt Nam: 0,5). */
  quantity: string;
  /** Nguyên liệu tùy chọn: chỉ trừ khi người dùng bật. */
  included: boolean;
  /** E01b: phần thiếu coi như lấy ngoài tủ. */
  outside: boolean;
  /** E01: lô hết hạn người dùng tích chọn dùng (BR15). */
  expiredPicked: string[];
}

function toDisplay(base: number, factor: number): number {
  return Math.round((base / factor) * 100) / 100;
}

/** Nháp từ xem trước M06; `displayUnits` là đơn vị nguyên liệu theo công thức (thiếu thì dùng đơn vị cơ sở). */
export function buildCookDraft(preview: CookPreview, displayUnits: Record<string, string | undefined>, catalog: Catalog | undefined): CookDraftLine[] {
  return preview.lines.map((l) => {
    const wanted = catalog?.units.find((u) => u.id === displayUnits[l.foodId]);
    const unit = wanted && wanted.dimension === l.dimension ? wanted : catalog?.units.find((u) => u.id === l.unitId);
    const factor = unit?.factorToBase ?? 1;
    return {
      foodId: l.foodId,
      name: l.name,
      optional: l.optional,
      baseUnitId: l.unitId,
      displayUnitId: unit?.id ?? l.unitId,
      displayUnitName: unit?.name ?? '',
      factor,
      required: l.requiredQuantity,
      short: l.shortQuantity,
      lots: l.deductions,
      expiredLots: l.expiredLots,
      quantity: formatQuantity(toDisplay(l.requiredQuantity, factor)),
      included: !l.optional,
      outside: false,
      expiredPicked: [],
    };
  });
}

const sum = (lots: PreviewLot[]) => lots.reduce((a, l) => a + l.quantity, 0);

/** Lượng tối đa trừ được từ tủ (cơ sở): lô chưa hết hạn trong bảng xem trước cộng lô hết hạn đã tích. */
export function availableBase(l: CookDraftLine): number {
  return sum(l.lots) + sum(l.expiredLots.filter((x) => l.expiredPicked.includes(x.lotId)));
}

/** Vấn đề cần xử lý trước khi xác nhận: thiếu tồn kho chưa "Bỏ qua" (4a), hoặc chỉ còn lô hết hạn chưa tích chọn (4b). */
export function lineIssue(l: CookDraftLine): 'short' | 'expiredOnly' | null {
  if (!l.included) return null;
  if (l.lots.length === 0 && l.expiredLots.length > 0 && l.expiredPicked.length === 0 && !l.outside) return 'expiredOnly';
  if (l.short > 0 && !l.outside && l.expiredPicked.length === 0) return 'short';
  return null;
}

/** Lượng thực dùng theo cơ sở (2 chữ số thập phân) từ chữ người dùng nhập; null nếu không hợp lệ. Cho phép 0. */
export function quantityBase(l: Pick<CookDraftLine, 'quantity' | 'factor'>): number | null {
  const t = l.quantity.trim();
  if (t === '0' || t === '') return t === '0' ? 0 : null;
  const q = parseQuantity(t);
  return q ? Math.round(Number(q) * l.factor * 100) / 100 : null;
}

/** Lỗi lượng theo từng dòng đang dùng (MSG16). */
export function cookLineErrors(lines: CookDraftLine[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of lines) if (l.included && quantityBase(l) === null) out[l.foodId] = COOK_MSG.quantity;
  return out;
}

/** Có thể bấm "Xác nhận": mọi dòng đang dùng hợp lệ và không còn vấn đề chưa xử lý. */
export function canConfirm(lines: CookDraftLine[]): boolean {
  return Object.keys(cookLineErrors(lines)).length === 0 && lines.every((l) => lineIssue(l) === null);
}

/** Lượng phần thiếu (hiển thị) của dòng: "0,2 kg". */
export function shortLabel(l: CookDraftLine): string {
  return `${formatQuantity(toDisplay(l.short, l.factor))} ${l.displayUnitName}`.trim();
}

/** Lượng hiển thị của một lô trong bảng xem trước: "0,4 kg". */
export function lotQuantityLabel(l: CookDraftLine, lot: PreviewLot): string {
  return `${formatQuantity(toDisplay(lot.quantity, l.factor))} ${l.displayUnitName}`.trim();
}

/**
 * Thân POST M06. Bỏ qua trừ kho → `skipStock`. Ngược lại gửi một dòng cho mỗi nguyên liệu đang dùng (backend không nhận hai dòng cùng thực phẩm, và nguyên liệu không có dòng thì không bị trừ):
 * lượng theo đơn vị cơ sở, bị chặn ở lượng tối đa trừ được khi đã "Bỏ qua" phần thiếu; `lotIds` chỉ gửi khi có lô hết hạn được tích (kèm các lô chưa hết hạn), còn lại để backend trừ FEFO.
 */
export function buildCookBody(lines: CookDraftLine[], servings: number, skipStock: boolean): CookInput {
  if (skipStock) return { servings, skipStock: true };
  const out: CookLineInput[] = [];
  for (const l of lines) {
    if (!l.included) continue;
    let qty = quantityBase(l) ?? 0;
    if (l.outside || l.expiredPicked.length > 0) qty = Math.min(qty, availableBase(l));
    qty = Math.round(qty * 100) / 100;
    const picked = l.expiredPicked.length > 0 && qty > 0;
    out.push({
      foodId: l.foodId,
      unitId: l.baseUnitId,
      quantity: qty === 0 ? 0 : qty.toFixed(2),
      ...(picked ? { lotIds: [...l.lots.map((x) => x.lotId), ...l.expiredPicked] } : {}),
    });
  }
  return { servings, lines: out };
}

/** Kết quả hiển thị sau khi xác nhận: món đã nấu (kể cả `alreadyCooked`) và có trừ kho hay không. */
export function cookOutcome(r: Pick<CookResult, 'alreadyCooked' | 'skippedStock'>): { alreadyCooked: boolean; stockDeducted: boolean } {
  return { alreadyCooked: r.alreadyCooked, stockDeducted: !r.skippedStock };
}
