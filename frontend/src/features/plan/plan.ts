import { api, newIdempotencyKey, type Schemas } from '@/api';
import { addDays, diffDays, formatDayMonth } from '@/features/shared/format';
import { MSG10 } from '@/features/shared/messages';
import type { MissingResult } from '@/features/recipes/recipes';

export type Meal = Schemas['Meal'];
export type MealInput = Schemas['MealInput'];
export type MealPatch = Schemas['MealPatch'];

/** Món mới gửi M02: công thức hoặc tên tự do (kiểu sinh từ OpenAPI là union khó dùng nên khai báo lại). */
export interface NewMeal {
  recipeId?: string;
  name?: string;
  date: string;
  mealSlot: MealSlot;
  servings: number;
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner';
export const MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner'];
export const MEAL_SLOT_LABEL: Record<MealSlot, string> = { breakfast: 'Sáng', lunch: 'Trưa', dinner: 'Tối' };

/** Cửa sổ lập kế hoạch mặc định (`mealplan.horizonDays`, BR18); backend là nơi quyết định cuối cùng và không trả giá trị này cho client. */
export const MEAL_HORIZON_DAYS = 28;

export const MEAL_MSG = {
  saved: MSG10,
  /** MSG28. */
  window: (n: number) => `Chỉ có thể lập kế hoạch từ hôm nay đến ${n} ngày tới.`,
  nameInvalid: 'Tên món không hợp lệ: 2–100 ký tự.',
  servingsInvalid: 'Số khẩu phần không hợp lệ: số nguyên từ 1 đến 20.',
  cookedLocked: 'Món đã nấu không thể sửa hoặc xóa.',
  required: 'Vui lòng nhập đầy đủ các trường bắt buộc.',
} as const;

// ---- Ngày, tuần ----

const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** Thứ trong tuần dạng "T2"… "CN" của ngày YYYY-MM-DD. */
export function dowLabel(iso: string): string {
  return DOW[new Date(`${iso}T00:00:00Z`).getUTCDay()];
}

/** Ngày đầu tuần (thứ Hai) chứa ngày đã cho. */
export function weekStart(iso: string): string {
  const dow = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDays(iso, dow === 0 ? -6 : 1 - dow);
}

export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function shiftWeek(start: string, weeks: number): string {
  return addDays(start, weeks * 7);
}

/** "T2 08/12 – CN 14/12". */
export function weekRangeLabel(start: string): string {
  const end = addDays(start, 6);
  return `${dowLabel(start)} ${formatDayMonth(start)} – ${dowLabel(end)} ${formatDayMonth(end)}`;
}

/** "T6 12/12". */
export function dayLabel(iso: string): string {
  return `${dowLabel(iso)} ${formatDayMonth(iso)}`;
}

/** "Tối T6 12/12" (tiêu đề sheet chọn món). */
export function slotTitle(iso: string, slot: MealSlot): string {
  return `${MEAL_SLOT_LABEL[slot]} ${dayLabel(iso)}`;
}

/** Ngày nằm trong khoảng được lập kế hoạch: từ hôm nay đến `horizon` ngày tới (BR18). */
export function isPlannable(date: string, today: string, horizon = MEAL_HORIZON_DAYS): boolean {
  const d = diffDays(today, date);
  return d >= 0 && d <= horizon;
}

export function planWindow(today: string, horizon = MEAL_HORIZON_DAYS): { from: string; to: string } {
  return { from: today, to: addDays(today, horizon) };
}

// ---- Kiểm tra dữ liệu ----

export interface MealDraft {
  recipeId: string | null;
  name: string;
  date: string;
  slot: MealSlot;
  servings: number;
}

export interface MealErrors {
  name?: string;
  date?: string;
  servings?: string;
}

/** Kiểm tra BR18 phía máy khách: ngày trong cửa sổ (MSG28), khẩu phần 1–20, món tự do cần tên 2–100 ký tự. */
export function validateMeal(d: MealDraft, today: string, horizon = MEAL_HORIZON_DAYS): MealErrors {
  const errors: MealErrors = {};
  if (!isPlannable(d.date, today, horizon)) errors.date = MEAL_MSG.window(horizon);
  if (!Number.isInteger(d.servings) || d.servings < 1 || d.servings > 20) errors.servings = MEAL_MSG.servingsInvalid;
  if (!d.recipeId) {
    const n = d.name.trim();
    if (!n) errors.name = MEAL_MSG.required;
    else if (n.length < 2 || n.length > 100) errors.name = MEAL_MSG.nameInvalid;
  }
  return errors;
}

export function hasMealErrors(e: MealErrors): boolean {
  return !!(e.name || e.date || e.servings);
}

/** Khẩu phần mặc định khi thêm món: số thành viên của nhóm (UC17 bước 3), không gian Cá nhân là 1, giới hạn 1–20. */
export function defaultServings(kind: 'personal' | 'family' | string | undefined, memberCount: number | undefined): number {
  if (kind === 'personal' || !memberCount) return 1;
  return Math.min(20, Math.max(1, memberCount));
}

export function draftToMealInput(d: MealDraft): NewMeal {
  return { ...(d.recipeId ? { recipeId: d.recipeId } : { name: d.name.trim() }), date: d.date, mealSlot: d.slot, servings: d.servings };
}

// ---- Truy vấn và thao tác ----

const MAX_PAGES = 10;

/** Các món trong khoảng ngày (M01), đi hết các trang. */
export async function fetchMeals(spaceId: string, from: string, to: string): Promise<Meal[]> {
  const out: Meal[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const r = await api.get<{ items: Meal[] }>(`/spaces/${spaceId}/meals`, { from, to, limit: 100, ...(cursor ? { cursor } : {}) });
    out.push(...r.data.items);
    cursor = r.nextCursor || undefined;
    if (!cursor) break;
  }
  return out;
}

export async function addMeal(spaceId: string, input: NewMeal, idempotencyKey = newIdempotencyKey()): Promise<Meal> {
  return (await api.request<Meal>({ method: 'POST', path: `/spaces/${spaceId}/meals`, body: input, idempotencyKey })).data;
}

/** Thêm nhiều món vào cùng một bữa (UC17 · A2, chọn nhiều); lỗi đầu tiên được ném ra, kèm số món đã thêm được ở `added`. */
export async function addMeals(spaceId: string, inputs: NewMeal[]): Promise<Meal[]> {
  const created: Meal[] = [];
  for (const input of inputs) {
    try {
      created.push(await addMeal(spaceId, input));
    } catch (e) {
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { added: created });
    }
  }
  return created;
}

/** Sửa món chưa nấu (M03, `If-Match` bằng version): đổi món, ngày, bữa hoặc khẩu phần. */
export async function updateMeal(spaceId: string, meal: Pick<Meal, 'id' | 'version'>, patch: MealPatch): Promise<Meal> {
  return (await api.request<Meal>({ method: 'PATCH', path: `/spaces/${spaceId}/meals/${meal.id}`, body: patch, ifMatch: meal.version, idempotencyKey: newIdempotencyKey() })).data;
}

export async function deleteMeal(spaceId: string, mealId: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/spaces/${spaceId}/meals/${mealId}`, idempotencyKey: newIdempotencyKey() });
}

/** Hoàn tác xóa (trong 5 giây): tạo lại món với cùng nội dung. */
export async function restoreMeal(spaceId: string, meal: Pick<Meal, 'recipeId' | 'name' | 'date' | 'mealSlot' | 'servings'>): Promise<Meal> {
  return addMeal(spaceId, { ...(meal.recipeId ? { recipeId: meal.recipeId } : { name: meal.name }), date: meal.date, mealSlot: meal.mealSlot, servings: meal.servings });
}

// ---- Gom nhóm và trạng thái ----

export type MealGrid = Record<string, Record<MealSlot, Meal[]>>;

/** Gom món theo ngày rồi theo bữa; món trong một bữa giữ thứ tự API. */
export function groupMeals(meals: Meal[]): MealGrid {
  const grid: MealGrid = {};
  for (const m of meals) {
    const day = (grid[m.date] ??= { breakfast: [], lunch: [], dinner: [] });
    day[m.mealSlot].push(m);
  }
  return grid;
}

export function mealsOf(grid: MealGrid, date: string, slot: MealSlot): Meal[] {
  return grid[date]?.[slot] ?? [];
}

/** Chỉ món Dự kiến mới sửa, xóa được (BR18, C1b). */
export function canEditMeal(m: Pick<Meal, 'status'>): boolean {
  return m.status === 'planned';
}

/** Món có thể xác nhận nấu (UC19): Dự kiến, hôm nay hoặc đã qua. */
export function isCookable(m: Pick<Meal, 'status' | 'date'>, today: string): boolean {
  return m.status === 'planned' && m.date <= today;
}

/** Món Dự kiến dùng công thức `recipeId`, hôm nay hoặc đã qua (nấu được), mới nhất trước (UC19, nút "Đã nấu" ở chi tiết công thức). */
export function cookableMeals(meals: Meal[], recipeId: string | undefined, today: string): Meal[] {
  if (!recipeId) return [];
  return meals.filter((m) => m.recipeId === recipeId && isCookable(m, today)).sort((a, b) => (a.date === b.date ? MEAL_SLOTS.indexOf(b.mealSlot) - MEAL_SLOTS.indexOf(a.mealSlot) : a.date < b.date ? 1 : -1));
}

/** Món cùng công thức (hoặc cùng tên tự do) đã có trong bữa (E03): để hỏi tăng khẩu phần hay thêm dòng mới. */
export function findDuplicate(existing: Meal[], input: { recipeId?: string | null; name?: string }): Meal | undefined {
  return existing.find((m) => m.status === 'planned' && (input.recipeId ? m.recipeId === input.recipeId : !m.recipeId && m.name.trim().toLowerCase() === (input.name ?? '').trim().toLowerCase()));
}

// ---- Bù thiếu từ lịch (UC10 · A, S15) ----

export const PLAN_SHOPPING_MSG = {
  /** MSG15. */
  enough: 'Tủ lạnh đã có đủ nguyên liệu cho các bữa ăn đã chọn.',
} as const;

/** Xem trước phần thiếu cho các bữa trong khoảng ngày (S15 dryRun, không ghi). */
export async function previewShoppingFromPlan(spaceId: string, from: string, to: string): Promise<MissingResult> {
  return (await api.request<MissingResult>({ method: 'POST', path: `/spaces/${spaceId}/shopping-lists/generate`, body: { dryRun: true, from, to } })).data;
}

export interface PlanShoppingLine {
  foodId: string;
  unitId: string;
  /** Chuỗi thập phân tối đa hai chữ số gửi API. */
  quantity: string;
}

export type PlanShoppingTarget = { listId: string } | { plannedDate: string; name?: string };

/** Tạo danh sách mới hoặc gộp vào danh sách có sẵn từ các dòng đã chọn (S15 xác nhận). */
export async function confirmShoppingFromPlan(spaceId: string, from: string, to: string, lines: PlanShoppingLine[], target: PlanShoppingTarget): Promise<MissingResult> {
  const body = { from, to, lines, ...('listId' in target ? { targetListId: target.listId } : { plannedDate: target.plannedDate, ...(target.name ? { name: target.name } : {}) }) };
  return (await api.request<MissingResult>({ method: 'POST', path: `/spaces/${spaceId}/shopping-lists/generate`, body, idempotencyKey: newIdempotencyKey() })).data;
}

/** Kết quả xem trước rỗng nghĩa là tủ đã đủ nguyên liệu (MSG15). */
export function isStocked(r: { lines?: unknown[] } | undefined): boolean {
  return !!r && (r.lines?.length ?? 0) === 0;
}

// ---- Kéo thả trên lưới tuần (C2) ----

export interface CellRect {
  date: string;
  slot: MealSlot;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Ô lưới chứa điểm (x, y) theo tọa độ màn hình; null khi ngoài mọi ô. */
export function hitCell(rects: CellRect[], x: number, y: number): CellRect | null {
  return rects.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) ?? null;
}

/** Nhãn tooltip khi kéo: "Trưa T5 11/12". */
export function dropLabel(date: string, slot: MealSlot): string {
  return slotTitle(date, slot);
}
