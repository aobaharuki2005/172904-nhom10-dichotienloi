import { api, type Schemas } from '@/api';
import { newIdempotencyKey } from '@/api/ids';
import type { Catalog } from '@/features/catalog/queries';
import { addDays, formatDate, formatQuantity, parseDate, parseQuantity } from '@/features/shared/format';
import type { ShoppingItem } from '@/features/shopping/shopping';

import { LOCATION_LABEL, type StorageLocation } from './status';

export type StockResult = Schemas['StockResult'];
export type FoodSuggestion = Schemas['SearchFood'];

export const STOCK_MSG = {
  required: 'Vui lòng nhập đầy đủ các trường bắt buộc.',
  quantity: 'Số lượng phải là số dương, tối đa hai chữ số thập phân.',
  expiryBeforePurchase: 'Ngày hết hạn không được trước ngày mua.',
  saved: 'Đã lưu thay đổi.',
  alreadyStocked: 'Mặt hàng này đã được cất vào tủ trước đó – không tạo lô thứ hai.',
  freeName: 'Mặt hàng chưa thuộc danh mục thực phẩm. Chọn thực phẩm tương ứng hoặc bỏ qua mặt hàng này.',
  infoBr11: 'Hạn dùng đề xuất = ngày mua + hạn gợi ý tại vị trí (BR11). Sửa theo bao bì nếu cần.',
  newFoodInfo: (space: string) => `Thực phẩm được lưu riêng cho ${space} và chờ quản trị viên xem xét bổ sung vào danh mục chung.`,
  expiredTitle: 'Lưu thực phẩm đã hết hạn?',
  expiredBody: (iso: string) => `Ngày hết hạn ${formatDate(iso)} đã qua. Lô sẽ được lưu với trạng thái Đã hết hạn.`,
} as const;

/** Hạn đề xuất theo BR11: ngày mua + số ngày gợi ý tại vị trí; rỗng khi thực phẩm chưa có hạn gợi ý. */
export function suggestedExpiry(purchasedOn: string, shelfLives: Record<string, number> | undefined, location: StorageLocation): string {
  const days = shelfLives?.[location];
  return days && days > 0 ? addDays(purchasedOn, days) : '';
}

/** Một dòng rà soát khi cất mặt hàng đã mua vào tủ (UC11 · A2). */
export interface StockDraft {
  itemId: string;
  name: string;
  quantity: number;
  unitId: string;
  /** null: mặt hàng tên tự do chưa gắn thực phẩm (E01). */
  foodId: string | null;
  skipped: boolean;
  purchasedOn: string;
  cost: number | null;
  location: StorageLocation;
  shelfLives: Record<string, number>;
  expiresOn: string;
  expiryEdited: boolean;
  error?: string;
}

/** Ngày đánh dấu mua theo giờ Việt Nam (UTC+7), rơi về hôm nay khi thiếu. */
export function purchaseDate(item: Pick<ShoppingItem, 'purchasedAt'>, today: string): string {
  if (!item.purchasedAt) return today;
  const t = Date.parse(item.purchasedAt);
  return Number.isNaN(t) ? today : new Date(t + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

export function itemCost(item: Pick<ShoppingItem, 'unitPrice' | 'actualQuantity' | 'quantity'>): number | null {
  return item.unitPrice == null ? null : Math.round((item.actualQuantity ?? item.quantity) * item.unitPrice);
}

export function buildDraft(item: ShoppingItem, today: string, food?: FoodSuggestion): StockDraft {
  const purchasedOn = purchaseDate(item, today);
  const location = (food?.defaultLocation ?? 'chill') as StorageLocation;
  const shelfLives = food?.shelfLives ?? {};
  return {
    itemId: item.id,
    name: item.name,
    quantity: item.actualQuantity ?? item.quantity,
    unitId: item.unitId,
    foodId: item.foodId ?? null,
    skipped: false,
    purchasedOn,
    cost: itemCost(item),
    location,
    shelfLives,
    expiresOn: suggestedExpiry(purchasedOn, shelfLives, location),
    expiryEdited: false,
  };
}

/** Đổi vị trí: tính lại hạn đề xuất trừ khi người dùng đã sửa tay (3a). */
export function changeLocation(d: StockDraft, location: StorageLocation): StockDraft {
  return { ...d, location, error: undefined, expiresOn: d.expiryEdited ? d.expiresOn : suggestedExpiry(d.purchasedOn, d.shelfLives, location) };
}

/** Gắn thực phẩm cho mặt hàng tên tự do (2a): lấy vị trí mặc định và hạn gợi ý của thực phẩm. */
export function attachFood(d: StockDraft, food: Pick<FoodSuggestion, 'id' | 'defaultLocation' | 'shelfLives' | 'unitId'>): StockDraft {
  const location = food.defaultLocation as StorageLocation;
  return {
    ...d,
    foodId: food.id,
    location,
    shelfLives: food.shelfLives,
    expiresOn: suggestedExpiry(d.purchasedOn, food.shelfLives, location),
    expiryEdited: false,
    error: undefined,
  };
}

export function editExpiry(d: StockDraft, text: string): StockDraft {
  return { ...d, expiresOn: text, expiryEdited: true, error: undefined };
}

/** Ngày hết hạn nhập dạng dd/MM/yyyy hoặc YYYY-MM-DD đã chuẩn hóa; rỗng cho phép (máy chủ đề xuất). */
export function expiryIso(text: string): string | null {
  const t = text.trim();
  if (!t) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  return parseDate(t);
}

/** Vị trí đang chọn có hạn gợi ý để máy chủ tự đề xuất khi ô hạn để trống (không có thì máy chủ trả 400 mã 2002). */
export function hasSuggestedExpiry(d: Pick<StockDraft, 'purchasedOn' | 'shelfLives' | 'location'>): boolean {
  return suggestedExpiry(d.purchasedOn, d.shelfLives, d.location) !== '';
}

/** Kiểm tra từng dòng trước khi gửi (BR11): trả bản sao kèm lỗi MSG14/MSG02 tại dòng sai. */
export function validateDrafts(drafts: StockDraft[]): { drafts: StockDraft[]; ok: boolean } {
  let ok = true;
  const next = drafts.map((d) => {
    if (d.skipped) return { ...d, error: undefined };
    let error: string | undefined;
    if (d.foodId == null) error = STOCK_MSG.freeName;
    else {
      const iso = expiryIso(d.expiresOn);
      if (iso === null) error = 'Ngày hết hạn không hợp lệ: nhập theo dd/MM/yyyy.';
      else if (iso === '' && !hasSuggestedExpiry(d)) error = STOCK_MSG.required;
      else if (iso && iso < d.purchasedOn) error = STOCK_MSG.expiryBeforePurchase;
    }
    if (error) ok = false;
    return { ...d, error };
  });
  return { drafts: next, ok };
}

export function activeDrafts(drafts: StockDraft[]): StockDraft[] {
  return drafts.filter((d) => !d.skipped);
}

export function reviewSubtitle(count: number, listName: string): string {
  return `${count} mặt hàng · ${listName}`;
}

export function draftTitle(d: Pick<StockDraft, 'name' | 'quantity'>, unit: string): string {
  return `${d.name} · ${formatQuantity(d.quantity)} ${unit}`.trim();
}

/** Cất các dòng đã chọn vào tủ (S14); backend trả stocked hoặc already_stocked cho từng mặt hàng. */
export async function stockItems(spaceId: string, drafts: StockDraft[]): Promise<StockResult[]> {
  const items = drafts.map((d) => {
    const iso = expiryIso(d.expiresOn);
    return {
      itemId: d.itemId,
      ...(d.foodId ? { foodId: d.foodId } : {}),
      storageLocation: d.location,
      ...(iso ? { expiresOn: iso } : {}),
    };
  });
  const r = await api.request<{ results: StockResult[] }>({ method: 'POST', path: `/spaces/${spaceId}/shopping-items/stock`, body: { items }, idempotencyKey: newIdempotencyKey() });
  return r.data.results;
}

/** Số lô mới và số mặt hàng đã có trong tủ từ kết quả S14. */
export function stockSummary(results: Pick<StockResult, 'outcome'>[]): { created: number; existing: number } {
  const existing = results.filter((r) => r.outcome === 'already_stocked').length;
  return { created: results.length - existing, existing };
}

export function resultSubtitle(results: Pick<StockResult, 'outcome'>[], spaceLabel: string): string {
  const { created, existing } = stockSummary(results);
  const parts = [`${created} lô mới`];
  if (existing > 0) parts.push(`${existing} mặt hàng đã có trong tủ`);
  return `${parts.join(' · ')}${existing > 0 ? '' : ` · ${spaceLabel}`}`;
}

/** Dòng phụ của kết quả: "Ngăn mát · HSD 11/12/2025" và cụm còn hạn. */
export function resultLine(location: StorageLocation, expiresOn: string): string {
  return `${LOCATION_LABEL[location]} · HSD ${formatDate(expiresOn)}`;
}

// ---- Nhập tay (biến thể B) ----

export interface LotForm {
  foodId: string | null;
  newFood: { name: string; categoryId: string } | null;
  name: string;
  quantity: string;
  unitId: string | null;
  location: StorageLocation | null;
  purchasedOn: string;
  expiresOn: string;
  expiryEdited: boolean;
  notes: string;
}

export type LotErrors = Partial<Record<'food' | 'quantity' | 'unit' | 'location' | 'purchasedOn' | 'expiresOn' | 'notes', string>>;

/** Kiểm tra biểu mẫu B6: bắt buộc (MSG01), số lượng (MSG16), ngày (MSG14); chưa gồm xác nhận hạn đã qua (B7a). */
export function validateLot(f: LotForm, today: string): { errors: LotErrors; purchasedOn?: string; expiresOn?: string } {
  const errors: LotErrors = {};
  if (!f.foodId && !f.newFood) errors.food = STOCK_MSG.required;
  if (!f.unitId) errors.unit = STOCK_MSG.required;
  if (!f.location) errors.location = STOCK_MSG.required;
  if (!f.quantity.trim()) errors.quantity = STOCK_MSG.required;
  else if (!parseQuantity(f.quantity)) errors.quantity = STOCK_MSG.quantity;
  const purchasedOn = parseDate(f.purchasedOn);
  if (!f.purchasedOn.trim()) errors.purchasedOn = STOCK_MSG.required;
  else if (!purchasedOn) errors.purchasedOn = 'Ngày mua không hợp lệ: nhập theo dd/MM/yyyy.';
  else if (purchasedOn > today) errors.purchasedOn = 'Ngày mua không hợp lệ: không được sau hôm nay.';
  let expiresOn: string | undefined;
  if (!f.expiresOn.trim()) errors.expiresOn = STOCK_MSG.required;
  else {
    expiresOn = parseDate(f.expiresOn) ?? undefined;
    if (!expiresOn) errors.expiresOn = 'Ngày hết hạn không hợp lệ: nhập theo dd/MM/yyyy.';
    else if (purchasedOn && expiresOn < purchasedOn) errors.expiresOn = STOCK_MSG.expiryBeforePurchase;
  }
  if (f.notes.length > 200) errors.notes = 'Ghi chú không hợp lệ: tối đa 200 ký tự.';
  return { errors, purchasedOn: purchasedOn ?? undefined, expiresOn };
}

export function isExpired(expiresOn: string, today: string): boolean {
  return expiresOn < today;
}

export async function createLot(spaceId: string, f: LotForm, purchasedOn: string, expiresOn: string, confirmExpired: boolean): Promise<Schemas['Lot']> {
  const qty = parseQuantity(f.quantity);
  const body = {
    ...(f.foodId ? { foodId: f.foodId } : { newFood: f.newFood }),
    unitId: f.unitId,
    quantity: qty,
    storageLocation: f.location,
    purchasedOn,
    expiresOn,
    ...(f.notes.trim() ? { notes: f.notes.trim() } : {}),
    ...(confirmExpired ? { confirmExpired: true } : {}),
  };
  return (await api.request<Schemas['Lot']>({ method: 'POST', path: `/spaces/${spaceId}/lots`, body, idempotencyKey: newIdempotencyKey() })).data;
}

/** Loại thực phẩm dạng chữ cho dòng gợi ý: "Thực phẩm khác · hộp". */
export function suggestionMeta(s: Pick<FoodSuggestion, 'categoryId' | 'unitId'>, catalog: Catalog | undefined): string {
  const category = catalog?.categories.find((c) => c.id === s.categoryId)?.name;
  const unit = catalog?.units.find((u) => u.id === s.unitId)?.name;
  return [category, unit].filter(Boolean).join(' · ');
}
