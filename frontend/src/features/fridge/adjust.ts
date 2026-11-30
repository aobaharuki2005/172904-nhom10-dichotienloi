import { api } from '@/api';
import { newIdempotencyKey } from '@/api/ids';
import type { Catalog } from '@/features/catalog/queries';
import { addDays, formatDate, formatDayMonth, formatQuantity, formatVnd, parseDate, parseQuantity } from '@/features/shared/format';

import { LOCATION_LABEL, type StorageLocation } from './status';
import type { Lot, LotDetail } from './fridge';

export const ADJUST_MSG = {
  saved: 'Đã lưu thay đổi.',
  required: 'Vui lòng nhập đầy đủ các trường bắt buộc.',
  quantity: 'Số lượng phải là số dương, tối đa hai chữ số thập phân.',
  expiryBeforePurchase: 'Ngày hết hạn không được trước ngày mua.',
  readOnly: 'Đơn vị và ngày mua không sửa được. Lưu xong, trạng thái hạn dùng được tính lại (BR12).',
  over: (remaining: string) => `Lượng nhập vượt quá lượng còn lại (${remaining}).`,
  overInitial: (initial: string) => `Số lượng còn lại không được vượt quá lượng nhập ban đầu (${initial}).`,
  expiredOnlyTitle: 'Chỉ còn lô đã hết hạn',
  expiredOnlyBody: (name: string, iso: string) => `${name} chỉ còn lô đã hết hạn (HSD ${formatDate(iso)}). Bạn vẫn muốn dùng lô quá hạn, hay chuyển sang Bỏ đi?`,
  discardHint: 'Mặc định Hết hạn vì lô đã quá hạn. Giá trị lãng phí ước tính hiện sau khi xác nhận.',
  discardHintFresh: 'Giá trị lãng phí ước tính hiện sau khi xác nhận.',
} as const;

export const DISCARD_REASONS = ['Hết hạn', 'Hỏng', 'Khác'] as const;
export type DiscardReason = (typeof DISCARD_REASONS)[number];

export function defaultReason(lot: Pick<Lot, 'expiryState'>): DiscardReason {
  return lot.expiryState === 'expired' ? 'Hết hạn' : 'Hỏng';
}

const EPS = 1e-9;

function factorOf(catalog: Catalog | undefined, unitId: string): number {
  return catalog?.units.find((u) => u.id === unitId)?.factorToBase ?? 1;
}

function unitLabel(catalog: Catalog | undefined, unitId: string): string {
  return catalog?.units.find((u) => u.id === unitId)?.name ?? '';
}

/** Lô còn dùng được cho FEFO: đang hoạt động, chưa hết hạn, hạn sớm nhất trước. */
export function usableLots(lots: Lot[]): Lot[] {
  return lots
    .filter((l) => l.lifecycle === 'active' && l.remainingQuantity > 0 && l.expiryState !== 'expired')
    .sort((a, b) => (a.expiresOn < b.expiresOn ? -1 : a.expiresOn > b.expiresOn ? 1 : 0));
}

export function expiredLots(lots: Lot[]): Lot[] {
  return lots
    .filter((l) => l.lifecycle === 'active' && l.remainingQuantity > 0 && l.expiryState === 'expired')
    .sort((a, b) => (a.expiresOn < b.expiresOn ? -1 : 1));
}

/** Tổng lượng còn lại của các lô theo đơn vị `unitId`. */
export function totalIn(lots: Lot[], unitId: string, catalog: Catalog | undefined): number {
  const base = lots.reduce((s, l) => s + l.remainingQuantity * factorOf(catalog, l.unitId), 0);
  return base / factorOf(catalog, unitId);
}

export interface PreviewLine {
  lotId: string;
  text: string;
}

export interface UsePlan {
  lines: PreviewLine[];
  /** Lượng nhập vượt quá tổng còn lại của phạm vi trừ: MSG17. */
  error: string | null;
}

/** Xem trước trừ kho: FEFO trên các lô chưa hết hạn, hoặc chỉ trên một lô được chọn (B3a). */
export function planUse(input: string, unitId: string, scope: Lot[], catalog: Catalog | undefined): UsePlan {
  const parsed = parseQuantity(input);
  if (!parsed) return { lines: [], error: null };
  const wanted = Number(parsed);
  const total = totalIn(scope, unitId, catalog);
  if (wanted - total > EPS) {
    return { lines: [], error: ADJUST_MSG.over(`${formatQuantity(total)} ${unitLabel(catalog, unitId)}`.trim()) };
  }
  let left = wanted * factorOf(catalog, unitId);
  const lines: PreviewLine[] = [];
  for (const lot of scope) {
    if (left <= EPS) break;
    const lotFactor = factorOf(catalog, lot.unitId);
    const take = Math.min(left, lot.remainingQuantity * lotFactor);
    left -= take;
    const used = take / lotFactor;
    const remain = lot.remainingQuantity - used;
    const unit = unitLabel(catalog, lot.unitId);
    const head = `Lô HSD ${formatDayMonth(lot.expiresOn)}: ${formatQuantity(used)} ${unit}`.trim();
    lines.push({ lotId: lot.id, text: remain <= EPS ? `${head} – hết lô, chuyển Đã dùng hết` : `${head} – còn ${formatQuantity(remain)} ${unit}`.trim() });
  }
  return { lines, error: null };
}

export function consumeLot(spaceId: string, lotId: string, quantity: string, unitId: string, strategy: 'fefo' | 'lot') {
  return api.request<{ foodId: string }>({ method: 'POST', path: `/spaces/${spaceId}/lots/${lotId}/consume`, body: { quantity, unitId, strategy }, idempotencyKey: newIdempotencyKey() });
}

export interface DiscardResult {
  remainingQuantity: number;
  estimatedWasteCost?: number | null;
}

export async function discardLot(spaceId: string, lotId: string, quantity: string, reason: DiscardReason): Promise<DiscardResult> {
  return (await api.request<DiscardResult>({ method: 'POST', path: `/spaces/${spaceId}/lots/${lotId}/discard`, body: { quantity, reason }, idempotencyKey: newIdempotencyKey() })).data;
}

/** Toast sau khi bỏ đi: MSG10 kèm giá trị lãng phí ước tính khi có giá. */
export function discardToast(r: Pick<DiscardResult, 'estimatedWasteCost'>): string {
  return typeof r.estimatedWasteCost === 'number'
    ? `${ADJUST_MSG.saved} Giá trị lãng phí ước tính ${formatVnd(r.estimatedWasteCost)}.`
    : `${ADJUST_MSG.saved} Chưa đủ thông tin giá để ước tính lãng phí.`;
}

/** Kiểm tra lượng bỏ đi: MSG16 khi sai định dạng, MSG17 khi vượt lượng còn lại. */
export function validateDiscard(input: string, lot: Pick<Lot, 'remainingQuantity' | 'unitId'>, catalog: Catalog | undefined): { quantity?: string; error?: string } {
  const q = parseQuantity(input);
  if (!q) return { error: ADJUST_MSG.quantity };
  if (Number(q) - lot.remainingQuantity > EPS) return { error: ADJUST_MSG.over(`${formatQuantity(lot.remainingQuantity)} ${unitLabel(catalog, lot.unitId)}`.trim()) };
  return { quantity: q };
}

// ---- Sửa lô (A) ----

export interface LotEditForm {
  remaining: string;
  location: StorageLocation;
  expiresOn: string;
  notes: string;
}

export function lotToForm(lot: Pick<LotDetail, 'remainingQuantity' | 'storageLocation' | 'expiresOn' | 'notes'>): LotEditForm {
  return { remaining: formatQuantity(lot.remainingQuantity), location: lot.storageLocation, expiresOn: formatDate(lot.expiresOn), notes: lot.notes };
}

export type LotEditErrors = Partial<Record<'remaining' | 'expiresOn' | 'notes', string>>;

export function validateLotEdit(f: LotEditForm, lot: Pick<LotDetail, 'initialQuantity' | 'purchasedOn' | 'unitId'>, catalog: Catalog | undefined): { errors: LotEditErrors; remaining?: string; expiresOn?: string } {
  const errors: LotEditErrors = {};
  let remaining: string | undefined;
  if (!f.remaining.trim()) errors.remaining = ADJUST_MSG.required;
  else {
    const t = f.remaining.trim().replace(',', '.');
    // Cho phép 0 (hết lô) khác với lượng nhập mới.
    if (/^0+([.]0{1,2})?$/.test(t)) remaining = '0';
    else {
      const q = parseQuantity(f.remaining);
      if (!q) errors.remaining = ADJUST_MSG.quantity;
      else if (Number(q) - lot.initialQuantity > EPS) errors.remaining = ADJUST_MSG.overInitial(`${formatQuantity(lot.initialQuantity)} ${unitLabel(catalog, lot.unitId)}`.trim());
      else remaining = q;
    }
  }
  let expiresOn: string | undefined;
  if (!f.expiresOn.trim()) errors.expiresOn = ADJUST_MSG.required;
  else {
    expiresOn = parseDate(f.expiresOn) ?? undefined;
    if (!expiresOn) errors.expiresOn = 'Ngày hết hạn không hợp lệ: nhập theo dd/MM/yyyy.';
    else if (expiresOn < lot.purchasedOn) errors.expiresOn = ADJUST_MSG.expiryBeforePurchase;
  }
  if (f.notes.length > 200) errors.notes = 'Ghi chú không hợp lệ: tối đa 200 ký tự.';
  return { errors, remaining, expiresOn };
}

/** Chỉ gửi trường đã đổi (P04); lượng còn lại đi kèm If-Match của lô. */
export function lotPatch(lot: Pick<LotDetail, 'remainingQuantity' | 'storageLocation' | 'expiresOn' | 'notes'>, f: LotEditForm, remaining: string, expiresOn: string): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (Number(remaining) !== lot.remainingQuantity) patch.remainingQuantity = remaining;
  if (f.location !== lot.storageLocation) patch.storageLocation = f.location;
  if (expiresOn !== lot.expiresOn) patch.expiresOn = expiresOn;
  if (f.notes.trim() !== lot.notes) patch.notes = f.notes.trim();
  return patch;
}

export async function fetchLot(spaceId: string, lotId: string): Promise<LotDetail> {
  return (await api.get<LotDetail>(`/spaces/${spaceId}/lots/${lotId}`)).data;
}

export async function patchLot(spaceId: string, lotId: string, version: number, patch: Record<string, unknown>) {
  return (await api.request<Lot>({ method: 'PATCH', path: `/spaces/${spaceId}/lots/${lotId}`, body: patch, ifMatch: version, idempotencyKey: newIdempotencyKey() })).data;
}

/** 3a: hạn mới tính từ hôm nay theo hạn dùng gợi ý của vị trí mới; null khi thực phẩm chưa có hạn gợi ý tại vị trí đó. */
export function relocationOffer(foodName: string, location: StorageLocation, shelfLives: Record<string, number> | undefined, today: string): { days: number; expiresOn: string; message: string } | null {
  const days = shelfLives?.[location];
  if (!days || days <= 0) return null;
  const expiresOn = addDays(today, days);
  return { days, expiresOn, message: `${foodName} ở ${LOCATION_LABEL[location]} dùng được ${days} ngày. Đổi ngày hết hạn thành ${formatDate(expiresOn)} (tính từ hôm nay)?` };
}

/** Đơn giá theo đơn vị của lô (tổng giá / lượng nhập) cho dòng phụ: "8.000 ₫/bìa". */
export function lotUnitPrice(lot: Pick<Lot, 'totalCost' | 'initialQuantity' | 'unitId'>, catalog: Catalog | undefined): string | null {
  if (lot.totalCost == null || !(lot.initialQuantity > 0)) return null;
  return `${formatVnd(lot.totalCost / lot.initialQuantity)}/${unitLabel(catalog, lot.unitId)}`;
}
