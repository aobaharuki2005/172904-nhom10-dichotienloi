import { api } from '@/api';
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
