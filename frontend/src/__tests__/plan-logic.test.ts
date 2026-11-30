import { api } from '@/api';
import { addWithDuplicates } from '@/features/plan/addMeals';
import { hitCell, dropLabel } from '@/features/plan/plan';
import { mealInfo } from '@/features/plan/MealCard';
import {
  addMeals,
  canEditMeal,
  confirmShoppingFromPlan,
  dayLabel,
  defaultServings,
  draftToMealInput,
  fetchMeals,
  findDuplicate,
  groupMeals,
  isCookable,
  isPlannable,
  isStocked,
  mealsOf,
  planWindow,
  previewShoppingFromPlan,
  shiftWeek,
  slotTitle,
  updateMeal,
  validateMeal,
  weekDays,
  weekRangeLabel,
  weekStart,
} from '@/features/plan/plan';

jest.mock('@/api', () => ({ api: { get: jest.fn(), request: jest.fn() }, newIdempotencyKey: () => 'k' }));

const meal = (o: any = {}) => ({ id: 'm1', recipeId: 'r1', name: 'Thịt kho', date: '2025-12-08', mealSlot: 'dinner', servings: 4, status: 'planned', version: 2, cookedAt: null, cookedBy: null, skippedStock: false, ...o }) as any;

describe('tuần và ngày (hi-fi: T2 08/12 – CN 14/12)', () => {
  it('weekStart về thứ Hai, kể cả chủ nhật', () => {
    expect(weekStart('2025-12-08')).toBe('2025-12-08');
    expect(weekStart('2025-12-10')).toBe('2025-12-08');
    expect(weekStart('2025-12-14')).toBe('2025-12-08');
    expect(weekStart('2025-12-15')).toBe('2025-12-15');
  });
  it('nhãn tuần, ngày và bữa', () => {
    expect(weekRangeLabel('2025-12-08')).toBe('T2 08/12 – CN 14/12');
    expect(dayLabel('2025-12-12')).toBe('T6 12/12');
    expect(slotTitle('2025-12-12', 'dinner')).toBe('Tối T6 12/12');
    expect(weekDays('2025-12-08')).toHaveLength(7);
    expect(shiftWeek('2025-12-08', -1)).toBe('2025-12-01');
  });
});

describe('cửa sổ lập kế hoạch (BR18, MSG28)', () => {
  it('hôm nay đến 28 ngày tới', () => {
    expect(isPlannable('2025-12-08', '2025-12-08')).toBe(true);
    expect(isPlannable('2026-01-05', '2025-12-08')).toBe(true);
    expect(isPlannable('2026-01-06', '2025-12-08')).toBe(false);
    expect(isPlannable('2025-12-07', '2025-12-08')).toBe(false);
    expect(planWindow('2025-12-08')).toEqual({ from: '2025-12-08', to: '2026-01-05' });
  });
  it('validateMeal: MSG28, khẩu phần, tên tự do', () => {
    const base = { recipeId: 'r1', name: '', date: '2025-12-12', slot: 'dinner' as const, servings: 4 };
    expect(validateMeal(base, '2025-12-08')).toEqual({});
    expect(validateMeal({ ...base, date: '2025-12-01' }, '2025-12-08').date).toBe('Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới.');
    expect(validateMeal({ ...base, servings: 21 }, '2025-12-08').servings).toMatch(/1 đến 20/);
    expect(validateMeal({ ...base, recipeId: null }, '2025-12-08').name).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(validateMeal({ ...base, recipeId: null, name: 'Ăn ngoài' }, '2025-12-08')).toEqual({});
  });
  it('khẩu phần mặc định là số thành viên, Cá nhân là 1', () => {
    expect(defaultServings('family', 3)).toBe(3);
    expect(defaultServings('personal', 3)).toBe(1);
    expect(defaultServings('family', 30)).toBe(20);
    expect(defaultServings('family', undefined)).toBe(1);
  });
  it('draftToMealInput: công thức hoặc tên tự do', () => {
    expect(draftToMealInput({ recipeId: 'r1', name: 'x', date: '2025-12-12', slot: 'dinner', servings: 3 })).toEqual({ recipeId: 'r1', date: '2025-12-12', mealSlot: 'dinner', servings: 3 });
    expect(draftToMealInput({ recipeId: null, name: ' Ăn ngoài ', date: '2025-12-12', slot: 'lunch', servings: 2 })).toEqual({ name: 'Ăn ngoài', date: '2025-12-12', mealSlot: 'lunch', servings: 2 });
  });
});

describe('gom món và trạng thái', () => {
  const ms = [meal({ id: 'a' }), meal({ id: 'b', mealSlot: 'breakfast', status: 'cooked' }), meal({ id: 'c', date: '2025-12-09' })];
  it('groupMeals theo ngày và bữa', () => {
    const g = groupMeals(ms);
    expect(mealsOf(g, '2025-12-08', 'dinner').map((m) => m.id)).toEqual(['a']);
    expect(mealsOf(g, '2025-12-08', 'lunch')).toEqual([]);
    expect(mealsOf(g, '2025-12-20', 'lunch')).toEqual([]);
  });
  it('chỉ sửa món Dự kiến; chỉ nấu món Dự kiến từ hôm nay trở về trước', () => {
    expect(canEditMeal({ status: 'planned' })).toBe(true);
    expect(canEditMeal({ status: 'cooked' })).toBe(false);
    expect(isCookable({ status: 'planned', date: '2025-12-08' }, '2025-12-08')).toBe(true);
    expect(isCookable({ status: 'planned', date: '2025-12-10' }, '2025-12-08')).toBe(false);
    expect(isCookable({ status: 'cooked', date: '2025-12-01' }, '2025-12-08')).toBe(false);
  });
  it('E03: món trùng trong bữa', () => {
    expect(findDuplicate([meal()], { recipeId: 'r1' })?.id).toBe('m1');
    expect(findDuplicate([meal()], { recipeId: 'r2' })).toBeUndefined();
    expect(findDuplicate([meal({ recipeId: null, name: 'Ăn ngoài' })], { name: ' ăn ngoài ' })?.id).toBe('m1');
    expect(findDuplicate([meal({ status: 'cooked' })], { recipeId: 'r1' })).toBeUndefined();
  });
});

describe('API', () => {
  beforeEach(() => jest.clearAllMocks());
  it('fetchMeals đi hết các trang theo cursor', async () => {
    (api.get as jest.Mock)
      .mockResolvedValueOnce({ data: { items: [meal({ id: 'a' })] }, nextCursor: 'c2' })
      .mockResolvedValueOnce({ data: { items: [meal({ id: 'b' })] }, nextCursor: '' });
    const r = await fetchMeals('s1', '2025-12-08', '2025-12-14');
    expect(r.map((m) => m.id)).toEqual(['a', 'b']);
    expect((api.get as jest.Mock).mock.calls[1][1]).toMatchObject({ cursor: 'c2', from: '2025-12-08', to: '2025-12-14' });
  });
  it('updateMeal gửi If-Match bằng version', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: meal() });
    await updateMeal('s1', meal(), { servings: 5 });
    expect((api.request as jest.Mock).mock.calls[0][0]).toMatchObject({ method: 'PATCH', path: '/spaces/s1/meals/m1', ifMatch: 2, body: { servings: 5 } });
  });
  it('addMeals báo số món đã thêm khi lỗi giữa chừng', async () => {
    (api.request as jest.Mock).mockResolvedValueOnce({ data: meal({ id: 'x' }) }).mockRejectedValueOnce(new Error('boom'));
    const err: any = await addMeals('s1', [{ recipeId: 'r1', date: 'd', mealSlot: 'lunch', servings: 1 }, { recipeId: 'r2', date: 'd', mealSlot: 'lunch', servings: 1 }] as any).catch((e) => e);
    expect(err.added.map((m: any) => m.id)).toEqual(['x']);
  });
  it('S15: xem trước dryRun, xác nhận gửi dòng đã chọn và đích', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: { lines: [], skippedMeals: [], suggestedPlannedDate: '2025-12-08' } });
    const r = await previewShoppingFromPlan('s1', '2025-12-08', '2025-12-14');
    expect((api.request as jest.Mock).mock.calls[0][0].body).toEqual({ dryRun: true, from: '2025-12-08', to: '2025-12-14' });
    expect(isStocked(r as any)).toBe(true);
    await confirmShoppingFromPlan('s1', '2025-12-08', '2025-12-14', [{ foodId: 'f', unitId: 'u', quantity: '0.50' }], { plannedDate: '2025-12-10', name: 'Mua cho tuần' });
    expect((api.request as jest.Mock).mock.calls[1][0].body).toEqual({ from: '2025-12-08', to: '2025-12-14', lines: [{ foodId: 'f', unitId: 'u', quantity: '0.50' }], plannedDate: '2025-12-10', name: 'Mua cho tuần' });
    await confirmShoppingFromPlan('s1', 'a', 'b', [{ foodId: 'f', unitId: 'u', quantity: '1.00' }], { listId: 'l1' });
    expect((api.request as jest.Mock).mock.calls[2][0].body.targetListId).toBe('l1');
    expect((api.request as jest.Mock).mock.calls[2][0].body.plannedDate).toBeUndefined();
  });
});

describe('C2 kéo thả: ô đích', () => {
  const rects = [
    { date: '2025-12-08', slot: 'lunch' as const, x: 100, y: 200, w: 40, h: 56 },
    { date: '2025-12-09', slot: 'lunch' as const, x: 143, y: 200, w: 40, h: 56 },
  ];
  it('hitCell trả ô chứa điểm hoặc null', () => {
    expect(hitCell(rects, 120, 230)?.date).toBe('2025-12-08');
    expect(hitCell(rects, 160, 230)?.date).toBe('2025-12-09');
    expect(hitCell(rects, 141.5, 230)).toBeNull();
    expect(hitCell(rects, 10, 10)).toBeNull();
  });
  it('nhãn tooltip', () => {
    expect(dropLabel('2025-12-11', 'lunch')).toBe('Trưa T5 11/12');
  });
});

describe('mealInfo (chế độ ngày)', () => {
  const m = (o: any = {}) => ({ servings: 3, status: 'planned', recipeId: 'r1', skippedStock: false, ...o });
  it('Đủ, Thiếu k, đang đối chiếu, món tự do, đã nấu', () => {
    expect(mealInfo(m(), { state: 'ok', shortages: [] })).toBe('3 khẩu phần · Đủ nguyên liệu');
    expect(mealInfo(m(), { state: 'short', shortages: ['Me 30 g', 'Cá 100 g'] })).toBe('3 khẩu phần · Thiếu 2 nguyên liệu');
    expect(mealInfo(m(), undefined)).toBe('3 khẩu phần · Đang đối chiếu…');
    expect(mealInfo(m({ recipeId: null }))).toBe('3 khẩu phần · Không đối chiếu nguyên liệu');
    expect(mealInfo(m({ status: 'cooked' }))).toBe('3 khẩu phần · Đã trừ kho · Không sửa được');
    expect(mealInfo(m({ status: 'cooked', skippedStock: true }))).toBe('3 khẩu phần · Không trừ kho · Không sửa được');
  });
});

describe('addWithDuplicates (E03)', () => {
  beforeEach(() => jest.clearAllMocks());
  const existing = meal({ id: 'e1', recipeId: 'r1', servings: 4 });
  it('không trùng thì thêm, không hỏi', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: meal({ id: 'n1', recipeId: 'r2' }) });
    const ask = jest.fn();
    const r = await addWithDuplicates('s1', [{ recipeId: 'r2', date: '2025-12-08', mealSlot: 'dinner', servings: 2 }], [existing], ask);
    expect(r).toEqual({ created: 1, increased: 0 });
    expect(ask).not.toHaveBeenCalled();
  });
  it('trùng + tăng khẩu phần cộng dồn tối đa 20', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: meal({ id: 'e1', servings: 20, version: 3 }) });
    const r = await addWithDuplicates('s1', [{ recipeId: 'r1', date: '2025-12-08', mealSlot: 'dinner', servings: 18 }], [existing], async () => 'increase');
    expect(r).toEqual({ created: 0, increased: 1 });
    expect((api.request as jest.Mock).mock.calls[0][0]).toMatchObject({ method: 'PATCH', body: { servings: 20 }, ifMatch: 2 });
  });
  it('trùng + thêm dòng mới; món vừa thêm cũng được tính là trùng cho món sau', async () => {
    (api.request as jest.Mock).mockResolvedValue({ data: meal({ id: 'n2', recipeId: 'r1', servings: 2 }) });
    const ask = jest.fn().mockResolvedValue('new');
    const r = await addWithDuplicates('s1', [{ recipeId: 'r1', date: 'd', mealSlot: 'dinner', servings: 2 }, { recipeId: 'r1', date: 'd', mealSlot: 'dinner', servings: 2 }], [existing], ask);
    expect(r).toEqual({ created: 2, increased: 0 });
    expect(ask).toHaveBeenCalledTimes(2);
  });
});

describe('cookableMeals (UC19)', () => {
  const { cookableMeals } = require('@/features/plan/plan');
  const m = (id: string, date: string, mealSlot: string, o: any = {}) => ({ id, recipeId: 'r1', status: 'planned', date, mealSlot, servings: 2, ...o });
  it('chỉ món Dự kiến của công thức, hôm nay hoặc đã qua, mới nhất trước', () => {
    const list = [m('a', '2025-12-06', 'dinner'), m('b', '2025-12-08', 'breakfast'), m('c', '2025-12-08', 'dinner'), m('d', '2025-12-09', 'lunch'), m('e', '2025-12-07', 'lunch', { status: 'cooked' }), m('f', '2025-12-07', 'lunch', { recipeId: 'r2' })];
    expect(cookableMeals(list, 'r1', '2025-12-08').map((x: any) => x.id)).toEqual(['c', 'b', 'a']);
    expect(cookableMeals(list, undefined, '2025-12-08')).toEqual([]);
  });
});
