import { api, newIdempotencyKey, type Schemas } from '@/api';
import { formatQuantity, formatTime, formatVnd, parseQuantity } from '@/features/shared/format';

export type ShoppingList = Schemas['ShoppingList'];
export type ShoppingListSummary = Schemas['ShoppingListSummary'];
export type ShoppingItem = Schemas['ShoppingItem'];
export type ShoppingMonth = Schemas['ShoppingMonth'];

export const SHOPPING_MSG = {
  required: 'Vui lòng nhập đầy đủ các trường bắt buộc.',
  nameInvalid: 'Tên danh sách không hợp lệ: 1–100 ký tự.',
  datePast: 'Ngày dự kiến mua không hợp lệ: không được ở quá khứ.',
  dateFormat: 'Ngày dự kiến mua không hợp lệ: nhập theo dạng dd/MM/yyyy.',
  quantity: 'Số lượng phải là số dương, tối đa hai chữ số thập phân.',
  itemName: 'Tên thực phẩm không hợp lệ: 1–100 ký tự.',
  notes: 'Ghi chú không hợp lệ: tối đa 200 ký tự.',
  stocked: 'Mặt hàng đã được cất vào tủ lạnh nên không thể sửa hoặc hoàn tác.',
  saved: 'Đã lưu thay đổi.',
  noPermission: 'Bạn không có quyền thực hiện thao tác này.',
  merged: (name: string, quantity: string) => `“${name}” đã có trong danh sách, số lượng đã được cộng dồn thành ${quantity}.`,
} as const;

/** Kiểm tra tên và ngày dự kiến mua (BR08); trả thông báo lỗi theo từng ô. */
export function validateListInput(name: string, plannedDate: string | null, today: string): { name?: string; date?: string } {
  const errors: { name?: string; date?: string } = {};
  const n = name.trim();
  if (!n) errors.name = SHOPPING_MSG.required;
  else if (n.length > 100) errors.name = SHOPPING_MSG.nameInvalid;
  if (!plannedDate) errors.date = SHOPPING_MSG.dateFormat;
  else if (plannedDate < today) errors.date = SHOPPING_MSG.datePast;
  return errors;
}

/** Kiểm tra mặt hàng; trả lỗi theo trường (MSG01, MSG16, độ dài). */
export function validateItemDraft(d: { name: string; quantity: string; unitId: string | null; notes: string }): { name?: string; quantity?: string; unit?: string; notes?: string } {
  const e: { name?: string; quantity?: string; unit?: string; notes?: string } = {};
  const n = d.name.trim();
  if (!n) e.name = SHOPPING_MSG.required;
  else if (n.length > 100) e.name = SHOPPING_MSG.itemName;
  if (!d.quantity.trim()) e.quantity = SHOPPING_MSG.required;
  else if (!parseQuantity(d.quantity)) e.quantity = SHOPPING_MSG.quantity;
  if (!d.unitId) e.unit = SHOPPING_MSG.required;
  if (d.notes.length > 200) e.notes = SHOPPING_MSG.notes;
  return e;
}

export interface QuickAdd {
  quantity: string;
  unitId: string;
  name: string;
}

/** Tách "2 bó rau muống" thành lượng, đơn vị và tên; null nếu không đúng dạng "<số> <đơn vị> <tên>". */
export function parseQuickAdd(text: string, units: { id: string; name: string }[]): QuickAdd | null {
  const m = /^\s*(\d+(?:[.,]\d{1,2})?)\s+(\S+)\s+(.+?)\s*$/.exec(text);
  if (!m) return null;
  const quantity = parseQuantity(m[1]);
  const unit = units.find((u) => u.name.toLowerCase() === m[2].toLowerCase());
  if (!quantity || !unit) return null;
  return { quantity, unitId: unit.id, name: m[3] };
}

/** Thành tiền của mặt hàng đã mua: đơn giá (theo đơn vị) × số lượng thực tế; null khi chưa có đơn giá. */
export function lineCost(item: Pick<ShoppingItem, 'unitPrice' | 'actualQuantity' | 'quantity'>): number | null {
  return item.unitPrice == null ? null : Math.round((item.actualQuantity ?? item.quantity) * item.unitPrice);
}

/** Tiến độ: mặt hàng đã mua hoặc đã nhập tủ trên tổng, bỏ qua mặt hàng bỏ qua. */
export function progress(items: Pick<ShoppingItem, 'status'>[]): { done: number; total: number } {
  const counted = items.filter((i) => i.status !== 'skipped');
  return { done: counted.filter((i) => i.status === 'purchased' || i.status === 'stocked').length, total: counted.length };
}

/** Mặt hàng vừa thêm có gộp vào dòng sẵn có không (BR09): id trả về đã có trong danh sách. */
export function wasMerged(existing: Pick<ShoppingItem, 'id'>[], returned: Pick<ShoppingItem, 'id'>): boolean {
  return existing.some((i) => i.id === returned.id);
}

export function mergedMessage(item: Pick<ShoppingItem, 'name' | 'quantity'>, unitName: string): string {
  return SHOPPING_MSG.merged(item.name, `${formatQuantity(item.quantity)} ${unitName}`.trim());
}

const base = (spaceId: string) => `/spaces/${spaceId}`;

export async function fetchLists(spaceId: string): Promise<ShoppingListSummary[]> {
  const r = await api.get<{ lists: ShoppingListSummary[] }>(`${base(spaceId)}/shopping-lists`, { status: ['draft', 'shopping'], limit: 50 });
  return r.data.lists;
}

export interface History {
  months: ShoppingMonth[];
  lists: ShoppingListSummary[];
}

export async function fetchHistory(spaceId: string): Promise<History> {
  const r = await api.get<{ lists: ShoppingListSummary[]; months?: ShoppingMonth[] }>(`${base(spaceId)}/shopping-lists`, { status: 'completed', groupBy: 'month', limit: 100 });
  return { lists: r.data.lists, months: r.data.months ?? [] };
}

export async function fetchList(spaceId: string, listId: string): Promise<{ list: ShoppingList; items: ShoppingItem[] }> {
  return (await api.get<{ list: ShoppingList; items: ShoppingItem[] }>(`${base(spaceId)}/shopping-lists/${listId}`)).data;
}

export async function createList(spaceId: string, input: { name: string; plannedDate: string; notes?: string }) {
  return (await api.request<ShoppingList>({ method: 'POST', path: `${base(spaceId)}/shopping-lists`, body: { ...input, name: input.name.trim() }, idempotencyKey: newIdempotencyKey() })).data;
}

export async function updateList(spaceId: string, listId: string, version: number, patch: { name?: string; plannedDate?: string; notes?: string }) {
  return (await api.request<ShoppingList>({ method: 'PATCH', path: `${base(spaceId)}/shopping-lists/${listId}`, body: patch, ifMatch: version, idempotencyKey: newIdempotencyKey() })).data;
}

export async function deleteList(spaceId: string, listId: string) {
  await api.request({ method: 'DELETE', path: `${base(spaceId)}/shopping-lists/${listId}`, idempotencyKey: newIdempotencyKey() });
}

export async function copyList(spaceId: string, listId: string, input: { name: string; plannedDate: string }) {
  return (await api.request<{ id: string }>({ method: 'POST', path: `${base(spaceId)}/shopping-lists/${listId}/copy`, body: input, idempotencyKey: newIdempotencyKey() })).data;
}

export interface CopyEdit {
  keep: boolean;
  quantity: string;
}

/**
 * Sao chép rồi chỉnh theo lựa chọn (UC08-A): API sao chép lấy cả danh sách,
 * nên mặt hàng bỏ chọn bị xóa và số lượng đã sửa được cập nhật sau khi tạo (không nguyên tử).
 */
export async function copyListWithEdits(
  spaceId: string,
  sourceId: string,
  input: { name: string; plannedDate: string },
  sourceItems: ShoppingItem[],
  edits: Record<string, CopyEdit>,
): Promise<{ id: string }> {
  const created = await copyList(spaceId, sourceId, input);
  const fresh = await fetchList(spaceId, created.id);
  const pool = [...fresh.items];
  for (const src of sourceItems) {
    const edit = edits[src.id];
    const at = pool.findIndex((c) => c.foodId === src.foodId && c.name === src.name && c.unitId === src.unitId);
    if (at < 0 || !edit) continue;
    const [copy] = pool.splice(at, 1);
    const q = parseQuantity(edit.quantity);
    if (!edit.keep) await deleteItem(spaceId, copy.id);
    else if (q && Number(q) !== src.quantity) await patchItem(spaceId, copy.id, copy.version, { quantity: q });
  }
  return created;
}

export async function addItem(spaceId: string, listId: string, input: { foodId?: string; name?: string; unitId: string; quantity: string; notes?: string }) {
  return (await api.request<ShoppingItem>({ method: 'POST', path: `${base(spaceId)}/shopping-lists/${listId}/items`, body: input, idempotencyKey: newIdempotencyKey() })).data;
}

export async function patchItem(spaceId: string, itemId: string, version: number, patch: { name?: string; quantity?: string; notes?: string; status?: 'skipped'; actualQuantity?: string; unitPrice?: number }) {
  return (await api.request<ShoppingItem>({ method: 'PATCH', path: `${base(spaceId)}/shopping-items/${itemId}`, body: patch, ifMatch: version, idempotencyKey: newIdempotencyKey() })).data;
}

export async function deleteItem(spaceId: string, itemId: string) {
  await api.request({ method: 'DELETE', path: `${base(spaceId)}/shopping-items/${itemId}`, idempotencyKey: newIdempotencyKey() });
}

/** Mặt hàng còn phân công được (BR10): Cần mua hoặc Đã phân công; mặt hàng đã mua, đã nhập tủ, bỏ qua bị bỏ qua khi lưu. */
export function splitAssignable<T extends Pick<ShoppingItem, 'status'>>(items: T[]): { assignable: T[]; skipped: T[] } {
  const assignable = items.filter((i) => i.status === 'to_buy' || i.status === 'assigned');
  return { assignable, skipped: items.filter((i) => !assignable.includes(i)) };
}

/** Số mặt hàng đang giao cho một người trong danh sách (chỉ tính mặt hàng còn ở trạng thái Đã phân công). */
export function assignedCount(items: Pick<ShoppingItem, 'status' | 'assigneeId'>[], userId: string): number {
  return items.filter((i) => i.status === 'assigned' && i.assigneeId === userId).length;
}

/** Thông báo sau khi giao việc: MSG10, hoặc chữ giao diện khi có mặt hàng bị bỏ qua (E05). */
export function assignResultMessage(assigned: number, skipped: number): string {
  return skipped > 0 ? `Đã giao ${assigned} mặt hàng. Bỏ qua ${skipped} mặt hàng đã mua.` : SHOPPING_MSG.saved;
}

export async function assignItem(spaceId: string, itemId: string, version: number, userId: string) {
  return (await api.request<ShoppingItem>({ method: 'PUT', path: `${base(spaceId)}/shopping-items/${itemId}/assignee`, body: { userId }, ifMatch: version, idempotencyKey: newIdempotencyKey() })).data;
}

export async function unassignItem(spaceId: string, itemId: string, version: number) {
  return (await api.request<ShoppingItem>({ method: 'DELETE', path: `${base(spaceId)}/shopping-items/${itemId}/assignee`, ifMatch: version, idempotencyKey: newIdempotencyKey() })).data;
}

/**
 * Giao (userId) hoặc bỏ giao (null) các mặt hàng đã chọn, lần lượt từng mặt hàng (API không có thao tác hàng loạt).
 * Mặt hàng không phân công được bị bỏ qua; lỗi đầu tiên (403 mất quyền, 409, mạng) được ném ra ngay.
 */
export async function assignItems(spaceId: string, items: ShoppingItem[], userId: string | null): Promise<{ done: number; skipped: number }> {
  const { assignable, skipped } = splitAssignable(items);
  const targets = userId === null ? assignable.filter((i) => i.assigneeId) : assignable;
  let done = 0;
  for (const item of targets) {
    if (userId === null) await unassignItem(spaceId, item.id, item.version);
    else await assignItem(spaceId, item.id, item.version, userId);
    done++;
  }
  return { done, skipped: skipped.length };
}

export const PURCHASE_MSG = {
  onBehalfTitle: 'Mua thay?',
  onBehalf: (name: string) => `Mặt hàng này đang được giao cho ${name}. Bạn có muốn đánh dấu mua thay không?`,
  conflictTitle: 'Dữ liệu đã thay đổi',
  conflict: 'Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục.',
  conflictAction: 'Xem lại danh sách',
} as const;

/** Mặt hàng đang giao cho người khác: đánh dấu mua cần xác nhận mua thay (BR10, MSG12). */
export function needsOnBehalf(item: Pick<ShoppingItem, 'status' | 'assigneeId'>, userId: string | undefined): boolean {
  return item.status === 'assigned' && !!item.assigneeId && item.assigneeId !== userId;
}

export interface PurchaseOutcome {
  outcome: 'purchased' | 'already_purchased';
  current: ShoppingItem;
}

export async function purchaseItem(spaceId: string, itemId: string, opts: { onBehalf?: boolean } = {}): Promise<PurchaseOutcome> {
  const r = await api.request<{ results: PurchaseOutcome[] }>({
    method: 'POST',
    path: `${base(spaceId)}/shopping-items/purchase`,
    body: { items: [{ itemId, ...(opts.onBehalf ? { onBehalf: true } : {}) }] },
    idempotencyKey: newIdempotencyKey(),
  });
  return r.data.results[0];
}

/** Kết quả đánh dấu: người khác đã mua trước (MSG35) hay thành công (kể cả chính mình đã mua, ví dụ thử lại). */
export function classifyPurchase(r: PurchaseOutcome, userId: string | undefined): 'purchased' | 'taken' {
  return r.outcome === 'already_purchased' && r.current.purchasedBy !== userId ? 'taken' : 'purchased';
}

export async function undoPurchase(spaceId: string, itemId: string) {
  await api.request({ method: 'POST', path: `${base(spaceId)}/shopping-items/${itemId}/undo-purchase`, idempotencyKey: newIdempotencyKey() });
}

/** Lưu số lượng thực tế và đơn giá sau khi đánh dấu; chỉ gửi phần thay đổi, null nếu không có gì đổi. */
export async function savePurchaseDetails(spaceId: string, item: ShoppingItem, input: { actualQuantity: string; unitPrice: number | null }): Promise<ShoppingItem | null> {
  const patch: { actualQuantity?: string; unitPrice?: number } = {};
  const currentQuantity = item.actualQuantity ?? item.quantity;
  if (Number(input.actualQuantity) !== currentQuantity) patch.actualQuantity = input.actualQuantity;
  if (input.unitPrice !== null && input.unitPrice !== item.unitPrice) patch.unitPrice = input.unitPrice;
  if (Object.keys(patch).length === 0) return null;
  return patchItem(spaceId, item.id, item.version, patch);
}

/** Dòng phụ mặt hàng đã mua: "Đã mua bởi Hiếu · 17:25 · 60.000 ₫", bỏ phần thiếu dữ liệu. */
export function purchaseSummary(item: Pick<ShoppingItem, 'purchasedAt' | 'unitPrice' | 'actualQuantity' | 'quantity'>, buyerName: string | undefined): string {
  const parts = [buyerName ? `Đã mua bởi ${buyerName}` : 'Đã mua'];
  if (item.purchasedAt) parts.push(formatTime(item.purchasedAt));
  const cost = lineCost(item);
  if (cost != null) parts.push(formatVnd(cost));
  return parts.join(' · ');
}
