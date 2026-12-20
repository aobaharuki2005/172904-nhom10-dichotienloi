import { api, newIdempotencyKey, type Schemas } from '@/api';
import type { Catalog } from '@/features/catalog/queries';
import { formatQuantity, parseQuantity } from '@/features/shared/format';
import { MSG01, MSG10, MSG16 } from '@/features/shared/messages';

export type Recipe = Schemas['Recipe'];
export type RecipeInput = Schemas['RecipeInput'];
export type Comparison = Schemas['Comparison'];
/** Kiểu sinh ra là hợp với `unknown` nên dùng kiểu cấu trúc. */
export interface MissingResult {
  lines?: MissingPreviewLine[];
  skippedMeals?: Schemas['MissingMeal'][];
  suggestedPlannedDate?: string;
  listId?: string;
}
export type MissingPreviewLine = Schemas['MissingPreviewLine'];

export type MealSlotValue = '' | 'breakfast' | 'lunch' | 'dinner';
/** Nguồn trong bộ sưu tập: Của tôi, Công thức mẫu, Yêu thích. */
export type RecipeSource = 'space' | 'template' | 'favorite';

export const RECIPE_SOURCES: { key: RecipeSource; label: string }[] = [
  { key: 'space', label: 'Của tôi' },
  { key: 'favorite', label: 'Yêu thích' },
  { key: 'template', label: 'Công thức mẫu' },
];

export const RECIPE_MSG = {
  saved: MSG10,
  required: MSG01,
  nameInvalid: 'Tên món không hợp lệ: 2–100 ký tự.',
  servingsInvalid: 'Khẩu phần chuẩn không hợp lệ: số nguyên từ 1 đến 20.',
  cookMinutesInvalid: 'Thời gian nấu không hợp lệ: số phút từ 0 đến 1440.',
  quantity: MSG16,
  notesInvalid: 'Ghi chú không hợp lệ: tối đa 1000 ký tự.',
  ingredientsRequired: MSG01,
  deleteTitle: 'Xóa công thức?',
  /** MSG19 (chữ theo hi-fi UC15 · E02b): nêu hệ quả khi còn món dự kiến dùng công thức. */
  deleteMessage: (name: string, plannedCount: number) =>
    `Bạn có chắc chắn muốn xóa công thức ${name}?${plannedCount > 0 ? ` ${plannedCount} món dự kiến trong lịch sẽ chuyển thành món tự do.` : ''}`,
  templateReadOnly: 'Công thức mẫu chỉ xem hoặc sao chép thành bản riêng.',
} as const;

// ---- Truy vấn ----

const MAX_PAGES = 10;

/** Bộ sưu tập công thức theo nguồn (R01), đi hết các trang (tối đa 1.000 công thức). */
export async function fetchRecipes(spaceId: string, opts: { source?: RecipeSource; q?: string } = {}): Promise<Recipe[]> {
  const out: Recipe[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const r = await api.get<{ items: Recipe[] }>(`/spaces/${spaceId}/recipes`, {
      limit: 100,
      ...(opts.source ? { source: opts.source } : {}),
      ...(opts.q?.trim() ? { q: opts.q.trim() } : {}),
      ...(cursor ? { cursor } : {}),
    });
    out.push(...r.data.items);
    cursor = r.nextCursor || undefined;
    if (!cursor) break;
  }
  return out;
}

/** Chi tiết và đối chiếu nguyên liệu với tủ (R03); `servings` nhân lượng nguyên liệu và đối chiếu theo khẩu phần đó. */
export async function fetchRecipe(spaceId: string, recipeId: string, servings?: number): Promise<Recipe> {
  return (await api.get<Recipe>(`/spaces/${spaceId}/recipes/${recipeId}`, servings ? { servings } : undefined)).data;
}

// ---- Thao tác ghi ----

export async function createRecipe(spaceId: string, input: RecipeInput, idempotencyKey = newIdempotencyKey()): Promise<Recipe> {
  return (await api.request<Recipe>({ method: 'POST', path: `/spaces/${spaceId}/recipes`, body: input, idempotencyKey })).data;
}

export async function updateRecipe(spaceId: string, recipeId: string, version: number, input: RecipeInput): Promise<Recipe> {
  return (await api.request<Recipe>({ method: 'PUT', path: `/spaces/${spaceId}/recipes/${recipeId}`, body: input, ifMatch: version, idempotencyKey: newIdempotencyKey() })).data;
}

export async function deleteRecipe(spaceId: string, recipeId: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/spaces/${spaceId}/recipes/${recipeId}`, idempotencyKey: newIdempotencyKey() });
}

/** Yêu thích (R06) hoặc bỏ yêu thích (R07); trạng thái yêu thích của người dùng chỉ biết qua danh sách `source=favorite`. */
export async function setFavorite(recipeId: string, favorite: boolean): Promise<void> {
  await api.request({ method: favorite ? 'PUT' : 'DELETE', path: `/me/favorite-recipes/${recipeId}`, idempotencyKey: newIdempotencyKey() });
}

/** Sao chép công thức mẫu thành bản riêng (R09). */
export async function copyRecipe(spaceId: string, recipeId: string, name?: string): Promise<Recipe> {
  return (await api.request<Recipe>({ method: 'POST', path: `/spaces/${spaceId}/recipes/${recipeId}/copy`, body: name ? { name } : {}, idempotencyKey: newIdempotencyKey() })).data;
}

// ---- Biểu mẫu tạo/sửa (UC15) ----

export interface IngredientDraft {
  /** Khóa cục bộ của dòng, để cập nhật và hiện lỗi theo dòng. */
  key: string;
  foodId: string | null;
  name: string;
  unitId: string | null;
  quantity: string;
  optional: boolean;
}

export interface RecipeDraft {
  name: string;
  servings: number;
  cookMinutes: string;
  mealSlot: MealSlotValue;
  ingredients: IngredientDraft[];
  steps: string[];
  notes: string;
}

export const EMPTY_DRAFT: RecipeDraft = { name: '', servings: 2, cookMinutes: '', mealSlot: '', ingredients: [], steps: [], notes: '' };

export interface DraftErrors {
  name?: string;
  servings?: string;
  cookMinutes?: string;
  /** Lỗi chung của khối nguyên liệu (chưa có dòng nào). */
  ingredients?: string;
  /** Lỗi theo khóa dòng nguyên liệu. */
  rows: Record<string, string>;
  notes?: string;
}

/** Kiểm tra BR17 phía máy khách: tên 2–100, khẩu phần 1–20, ít nhất một nguyên liệu có thực phẩm, đơn vị và lượng dương. */
export function validateDraft(d: RecipeDraft): DraftErrors {
  const errors: DraftErrors = { rows: {} };
  const name = d.name.trim();
  if (!name) errors.name = MSG01;
  else if (name.length < 2 || name.length > 100) errors.name = RECIPE_MSG.nameInvalid;
  if (!Number.isInteger(d.servings) || d.servings < 1 || d.servings > 20) errors.servings = RECIPE_MSG.servingsInvalid;
  const minutes = d.cookMinutes.trim();
  if (minutes && !(/^\d{1,4}$/.test(minutes) && Number(minutes) <= 1440)) errors.cookMinutes = RECIPE_MSG.cookMinutesInvalid;
  if (d.ingredients.length === 0) errors.ingredients = RECIPE_MSG.ingredientsRequired;
  for (const row of d.ingredients) {
    if (!row.foodId || !row.unitId || !row.quantity.trim()) errors.rows[row.key] = MSG01;
    else if (!parseQuantity(row.quantity)) errors.rows[row.key] = RECIPE_MSG.quantity;
  }
  if (d.notes.length > 1000) errors.notes = RECIPE_MSG.notesInvalid;
  return errors;
}

export function hasErrors(e: DraftErrors): boolean {
  return !!(e.name || e.servings || e.cookMinutes || e.ingredients || e.notes || Object.keys(e.rows).length);
}

/** Dữ liệu gửi R02/R04 từ biểu mẫu đã hợp lệ. */
export function draftToInput(d: RecipeDraft): RecipeInput {
  return {
    name: d.name.trim(),
    servings: d.servings,
    mealSlot: d.mealSlot,
    cookMinutes: d.cookMinutes.trim() ? Number(d.cookMinutes) : 0,
    steps: d.steps.map((s) => s.trim()).filter(Boolean),
    notes: d.notes.trim(),
    ingredients: d.ingredients.map((r) => ({ foodId: r.foodId!, unitId: r.unitId!, quantity: parseQuantity(r.quantity)!, optional: r.optional })),
  };
}

/** Điền biểu mẫu sửa từ công thức; tên nguyên liệu lấy từ danh bạ thực phẩm (API chỉ trả foodId). */
export function recipeToDraft(recipe: Recipe, names: Record<string, string>): RecipeDraft {
  return {
    name: recipe.name,
    servings: recipe.servings,
    cookMinutes: recipe.cookMinutes ? String(recipe.cookMinutes) : '',
    mealSlot: recipe.mealSlot,
    ingredients: recipe.ingredients.map((i, idx) => ({ key: `i${idx}`, foodId: i.foodId, name: names[i.foodId] ?? '', unitId: i.unitId, quantity: formatQuantity(i.quantity), optional: i.optional })),
    steps: recipe.steps ?? [],
    notes: recipe.notes,
  };
}

/** Dòng nguyên liệu trống mới cho biểu mẫu. */
export function newIngredientRow(seed: number): IngredientDraft {
  return { key: `n${seed}`, foodId: null, name: '', unitId: null, quantity: '', optional: false };
}

// ---- Đối chiếu nguyên liệu (UC16) ----

export type IngredientState = 'enough' | 'short' | 'none' | 'unknown';

export interface IngredientView {
  foodId: string;
  state: IngredientState;
  /** Lượng cần theo khẩu phần đang xem, đã quy về đơn vị của nguyên liệu: "500 g". */
  required: string;
  /** Phần thiếu khi state là short: "Thiếu 250 g"; còn lại rỗng. */
  shortLabel: string;
  optional: boolean;
  unitId: string;
}

function unitFactor(catalog: Catalog | undefined, unitId: string): number {
  return catalog?.units.find((u) => u.id === unitId)?.factorToBase ?? 1;
}

function qty(n: number, unitId: string, catalog: Catalog | undefined): string {
  return `${formatQuantity(n)} ${catalog?.units.find((u) => u.id === unitId)?.name ?? ''}`.trim();
}

/**
 * Nhãn từng nguyên liệu: Đủ, Thiếu một lượng cụ thể, Không có, hoặc Không xác định (không có dòng đối chiếu hoặc khác nhóm đại lượng).
 * R03 trả lượng đã nhân theo `servings` ở `ingredients` và đối chiếu ở `comparison` theo đơn vị cơ sở của nhóm đại lượng.
 */
export function ingredientViews(recipe: Pick<Recipe, 'ingredients' | 'comparison'>, catalog: Catalog | undefined): IngredientView[] {
  return recipe.ingredients.map((ing) => {
    const cmp = recipe.comparison?.find((c) => c.foodId === ing.foodId);
    const unit = catalog?.units.find((u) => u.id === ing.unitId);
    const base = { foodId: ing.foodId, optional: ing.optional, unitId: ing.unitId, required: qty(ing.quantity, ing.unitId, catalog) };
    if (!cmp || (unit && cmp.dimension !== unit.dimension)) return { ...base, state: 'unknown' as const, shortLabel: '' };
    const factor = unitFactor(catalog, ing.unitId);
    if (cmp.shortQty <= 0) return { ...base, state: 'enough' as const, shortLabel: '' };
    if (cmp.available <= 0) return { ...base, state: 'none' as const, shortLabel: '' };
    return { ...base, state: 'short' as const, shortLabel: `Thiếu ${qty(cmp.shortQty / factor, ing.unitId, catalog)}` };
  });
}

/** Số nguyên liệu bắt buộc còn thiếu hoặc không có (không tính tùy chọn). */
export function missingCount(views: Pick<IngredientView, 'state' | 'optional'>[]): number {
  return views.filter((v) => !v.optional && (v.state === 'short' || v.state === 'none')).length;
}

/** Dòng thông tin dưới tên: "30 phút · Bữa trưa, tối · Khẩu phần chuẩn 2". */
export function recipeSubtitle(r: Pick<Recipe, 'cookMinutes' | 'mealSlot' | 'servings'>): string {
  const parts: string[] = [];
  if (r.cookMinutes > 0) parts.push(`${r.cookMinutes} phút`);
  if (r.mealSlot) parts.push(`Bữa ${MEAL_SLOT_NAME[r.mealSlot]}`);
  parts.push(`Khẩu phần chuẩn ${r.servings}`);
  return parts.join(' · ');
}

const MEAL_SLOT_NAME: Record<'breakfast' | 'lunch' | 'dinner', string> = { breakfast: 'sáng', lunch: 'trưa', dinner: 'tối' };

/** Dòng phụ của thẻ công thức: "30 phút · 2 khẩu phần". */
export function recipeCardMeta(r: Pick<Recipe, 'cookMinutes' | 'servings'>): string {
  return `${r.cookMinutes > 0 ? `${r.cookMinutes} phút · ` : ''}${r.servings} khẩu phần`;
}

// ---- Bù thiếu từ công thức (UC10 · B, R08) ----

export interface ShortageSelection {
  foodId: string;
  unitId: string;
  /** Lượng đang chọn, chữ người dùng nhập (mặc định phần thiếu). */
  quantity: string;
}

/** Xem trước phần thiếu của công thức theo khẩu phần (R08 dryRun). */
export async function previewMissing(spaceId: string, recipeId: string, servings: number): Promise<MissingResult> {
  return (await api.request<MissingResult>({ method: 'POST', path: `/spaces/${spaceId}/recipes/${recipeId}/missing-to-list`, body: { dryRun: true, servings } })).data;
}

export type ShoppingTarget = { listId: string } | { plannedDate: string; name?: string };

/** Xác nhận thêm các dòng đã chọn vào danh sách có sẵn hoặc tạo danh sách mới (R08). */
export async function confirmMissing(spaceId: string, recipeId: string, servings: number, lines: ShortageSelection[], target: ShoppingTarget): Promise<MissingResult> {
  const body = {
    servings,
    lines: lines.map((l) => ({ foodId: l.foodId, unitId: l.unitId, quantity: parseQuantity(l.quantity)! })),
    ...('listId' in target ? { targetListId: target.listId } : { plannedDate: target.plannedDate, ...(target.name ? { name: target.name } : {}) }),
  };
  return (await api.request<MissingResult>({ method: 'POST', path: `/spaces/${spaceId}/recipes/${recipeId}/missing-to-list`, body, idempotencyKey: newIdempotencyKey() })).data;
}

/** Phần thiếu làm tròn lên hai chữ số thập phân để không mua thiếu: 0.333333 → "0.34". */
export function shortToQuantity(n: number): string {
  return (Math.ceil(n * 100 - 1e-9) / 100).toFixed(2);
}

/** Tên các nguyên liệu bắt buộc còn thiếu kèm lượng thiếu: ["Thịt ba chỉ 125 g", "Me 30 g"] (không có trong tủ thì lấy lượng cần). */
export function shortageNames(recipe: Pick<Recipe, 'ingredients' | 'comparison'>, catalog: Catalog | undefined, names: Record<string, string>): string[] {
  const views = ingredientViews(recipe, catalog);
  const out: string[] = [];
  views.forEach((v, i) => {
    if (v.optional || (v.state !== 'short' && v.state !== 'none')) return;
    const amount = v.state === 'short' ? v.shortLabel.replace(/^Thiếu /, '') : v.required;
    out.push(`${names[recipe.ingredients[i].foodId] ?? ''} ${amount}`.trim());
  });
  return out;
}
