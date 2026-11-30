import { api } from '@/api';
import {
  confirmMissing,
  draftToInput,
  EMPTY_DRAFT,
  fetchRecipe,
  fetchRecipes,
  hasErrors,
  ingredientViews,
  missingCount,
  newIngredientRow,
  recipeCardMeta,
  recipeSubtitle,
  recipeToDraft,
  setFavorite,
  shortToQuantity,
  updateRecipe,
  validateDraft,
} from '@/features/recipes/recipes';
import { failureKind, failureMessage } from '@/features/shared/messages';
import { ApiError } from '@/api/errors';

jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors'), api: { get: jest.fn(), request: jest.fn() }, newIdempotencyKey: () => 'k' }));

const catalog = { categories: [], locations: [], units: [
  { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true },
  { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
  { id: 'u-bo', name: 'bó', dimension: 'count', factorToBase: 1, isBase: true },
] } as any;

const row = (o: any = {}) => ({ ...newIngredientRow(1), foodId: 'f1', name: 'Cà chua', unitId: 'u-g', quantity: '300', ...o });
const draft = (o: any = {}) => ({ ...EMPTY_DRAFT, name: 'Canh chua cá lóc', servings: 2, cookMinutes: '30', ingredients: [row()], ...o });

describe('UC15 · kiểm tra biểu mẫu (BR17)', () => {
  it('hợp lệ không có lỗi và tạo dữ liệu gửi API', () => {
    expect(hasErrors(validateDraft(draft()))).toBe(false);
    expect(draftToInput(draft({ steps: [' Bước 1 ', ''], mealSlot: 'lunch', notes: ' ghi chú ' }))).toEqual({
      name: 'Canh chua cá lóc', servings: 2, mealSlot: 'lunch', cookMinutes: 30, steps: ['Bước 1'], notes: 'ghi chú',
      ingredients: [{ foodId: 'f1', unitId: 'u-g', quantity: '300.00', optional: false }],
    });
  });
  it('E01: MSG01 khi trống tên và nguyên liệu; MSG02 khi sai khẩu phần, thời gian, lượng', () => {
    const e = validateDraft({ ...EMPTY_DRAFT, servings: 0 });
    expect(e.name).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(e.ingredients).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(e.servings).toMatch(/Khẩu phần chuẩn không hợp lệ/);
    expect(validateDraft(draft({ cookMinutes: '2000' })).cookMinutes).toMatch(/Thời gian nấu không hợp lệ/);
    expect(validateDraft(draft({ name: 'A' })).name).toMatch(/Tên món không hợp lệ/);
    const rows = validateDraft(draft({ ingredients: [row({ key: 'a', quantity: '0,555' }), row({ key: 'b', foodId: null })] })).rows;
    expect(rows.a).toBe('Số lượng phải là số dương, tối đa hai chữ số thập phân.');
    expect(rows.b).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
  });
  it('recipeToDraft điền tên nguyên liệu từ danh bạ và định dạng lượng kiểu Việt', () => {
    const d = recipeToDraft({ name: 'X', servings: 2, cookMinutes: 0, mealSlot: 'lunch', notes: '', steps: null, ingredients: [{ foodId: 'f1', unitId: 'u-kg', quantity: 0.5, optional: true }] } as any, { f1: 'Cà chua' });
    expect(d.ingredients[0]).toMatchObject({ name: 'Cà chua', quantity: '0,5', optional: true });
    expect(d.steps).toEqual([]);
  });
});

describe('UC16 · đối chiếu nguyên liệu', () => {
  const recipe = {
    ingredients: [
      { foodId: 'a', unitId: 'u-g', quantity: 500, optional: false },
      { foodId: 'b', unitId: 'u-g', quantity: 300, optional: false },
      { foodId: 'c', unitId: 'u-g', quantity: 100, optional: true },
      { foodId: 'd', unitId: 'u-kg', quantity: 1, optional: false },
      { foodId: 'e', unitId: 'u-bo', quantity: 2, optional: false },
    ],
    comparison: [
      { foodId: 'a', unitId: 'u-g', required: 500, available: 1000, shortQty: 0, optional: false, dimension: 'mass' },
      { foodId: 'b', unitId: 'u-g', required: 300, available: 50, shortQty: 250, optional: false, dimension: 'mass' },
      { foodId: 'c', unitId: 'u-g', required: 100, available: 0, shortQty: 100, optional: true, dimension: 'mass' },
      { foodId: 'd', unitId: 'u-kg', required: 1000, available: 400, shortQty: 600, optional: false, dimension: 'mass' },
    ],
  } as any;
  it('Đủ, Thiếu một lượng cụ thể, Không có, Không xác định', () => {
    const v = ingredientViews(recipe, catalog);
    expect(v.map((x) => x.state)).toEqual(['enough', 'short', 'none', 'short', 'unknown']);
    expect(v[1].shortLabel).toBe('Thiếu 250 g');
    expect(v[3].shortLabel).toBe('Thiếu 0,6 kg');
    expect(v[0].required).toBe('500 g');
    expect(missingCount(v)).toBe(2);
  });
  it('khác nhóm đại lượng thì không xác định, không coi là đủ', () => {
    const v = ingredientViews({ ingredients: [{ foodId: 'a', unitId: 'u-bo', quantity: 1, optional: false }], comparison: [{ foodId: 'a', unitId: 'u-bo', required: 1, available: 5, shortQty: 0, optional: false, dimension: 'mass' }] } as any, catalog);
    expect(v[0].state).toBe('unknown');
  });
  it('dòng phụ của thẻ và chi tiết', () => {
    expect(recipeCardMeta({ cookMinutes: 30, servings: 2 })).toBe('30 phút · 2 khẩu phần');
    expect(recipeSubtitle({ cookMinutes: 30, mealSlot: 'lunch', servings: 2 })).toBe('30 phút · Bữa trưa · Khẩu phần chuẩn 2');
    expect(recipeSubtitle({ cookMinutes: 0, mealSlot: '', servings: 4 })).toBe('Khẩu phần chuẩn 4');
  });
  it('phần thiếu làm tròn lên hai chữ số', () => {
    expect(shortToQuantity(0.333333)).toBe('0.34');
    expect(shortToQuantity(250)).toBe('250.00');
    expect(shortToQuantity(0.5)).toBe('0.50');
  });
});

describe('API công thức', () => {
  beforeEach(() => jest.clearAllMocks());
  it('R01 đi hết trang và truyền nguồn; R03 truyền servings', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({ data: { items: [{ id: 'r1' }] }, nextCursor: 'n' }).mockResolvedValueOnce({ data: { items: [{ id: 'r2' }] }, nextCursor: '' });
    expect((await fetchRecipes('s1', { source: 'favorite', q: ' canh ' })).map((r) => r.id)).toEqual(['r1', 'r2']);
    expect((api.get as jest.Mock).mock.calls[0][1]).toEqual({ limit: 100, source: 'favorite', q: 'canh' });
    (api.get as jest.Mock).mockResolvedValue({ data: { id: 'r1' } });
    await fetchRecipe('s1', 'r1', 4);
    expect((api.get as jest.Mock).mock.calls[2]).toEqual(['/spaces/s1/recipes/r1', { servings: 4 }]);
  });
  it('R04 gửi If-Match; R06/R07 theo cờ; R08 xác nhận gửi dòng và đích', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: {} });
    await updateRecipe('s1', 'r1', 3, {} as any);
    expect((api.request as jest.Mock).mock.calls[0][0]).toMatchObject({ method: 'PUT', ifMatch: 3 });
    await setFavorite('r1', true);
    await setFavorite('r1', false);
    expect((api.request as jest.Mock).mock.calls.slice(1).map((c) => [c[0].method, c[0].path])).toEqual([['PUT', '/me/favorite-recipes/r1'], ['DELETE', '/me/favorite-recipes/r1']]);
    await confirmMissing('s1', 'r1', 4, [{ foodId: 'f', unitId: 'u', quantity: '0,5' }], { listId: 'l1' });
    expect((api.request as jest.Mock).mock.calls[3][0].body).toEqual({ servings: 4, lines: [{ foodId: 'f', unitId: 'u', quantity: '0.50' }], targetListId: 'l1' });
  });
});

describe('phân loại lỗi', () => {
  it('mất kết nối, 409, 403, 404, 400', () => {
    expect(failureKind(new ApiError({ kind: 'network', message: 'x' }))).toBe('offline');
    expect(failureKind(new ApiError({ kind: 'http', status: 409, message: 'x' }))).toBe('conflict');
    expect(failureKind(new ApiError({ kind: 'http', status: 403, message: 'x' }))).toBe('forbidden');
    expect(failureKind(new ApiError({ kind: 'http', status: 404, message: 'x' }))).toBe('notFound');
    expect(failureKind(new ApiError({ kind: 'http', status: 400, message: 'x' }))).toBe('invalid');
    expect(failureKind(new Error('x'))).toBe('other');
    expect(failureMessage(new ApiError({ kind: 'network', message: 'x' }))).toBe('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
  });
});
