import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import MealEdit from '@/app/meal-edit';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useLocalSearchParams: () => ({ id: 'b', date: '2025-12-08' }) }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn(), useFoodDirectory: jest.fn() }));
jest.mock('@/features/plan/queries', () => ({ useMeals: jest.fn() }));
jest.mock('@/features/recipes/queries', () => ({ useRecipe: jest.fn(), useRecipes: jest.fn() }));
jest.mock('@/features/plan/plan', () => ({ ...jest.requireActual('@/features/plan/plan'), updateMeal: jest.fn(), deleteMeal: jest.fn(), restoreMeal: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const pq = jest.requireMock('@/features/plan/queries');
const rq = jest.requireMock('@/features/recipes/queries');
const plan = jest.requireMock('@/features/plan/plan');
const home = jest.requireMock('@/features/home/queries');
const cq = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const base = { id: 'b', recipeId: 'r1', name: 'Thịt kho', date: '2025-12-08', mealSlot: 'dinner', servings: 4, status: 'planned', version: 2, skippedStock: false };

async function setup(meal: any = base, recipe: any = undefined) {
  pq.useMeals.mockReturnValue({ data: [meal], isError: false, refetch: jest.fn() });
  rq.useRecipe.mockReturnValue({ data: recipe });
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><MealEdit /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null, action: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  cq.useCatalog.mockReturnValue({ data: { categories: [], locations: [], units: [{ id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true }] } });
  cq.useFoodDirectory.mockReturnValue({ data: { f1: { id: 'f1', name: 'Thịt ba chỉ' } } });
  rq.useRecipes.mockImplementation((s: string) => ({ data: s === 'space' ? [{ id: 'r1', name: 'Thịt kho' }, { id: 'r2', name: 'Cá kho' }] : [] }));
  plan.updateMeal.mockResolvedValue({});
  plan.deleteMeal.mockResolvedValue(undefined);
});

describe('UC17 · C1 Sửa món', () => {
  it('điền sẵn món, khẩu phần, bữa, ngày; báo thiếu nguyên liệu theo khẩu phần', async () => {
    await setup(base, { id: 'r1', name: 'Thịt kho', ingredients: [{ foodId: 'f1', unitId: 'u-g', quantity: 625, optional: false }], comparison: [{ foodId: 'f1', unitId: 'u-g', required: 625, available: 500, shortQty: 125, optional: false, dimension: 'mass' }] });
    await screen.findByText('Sửa món');
    expect(screen.getByText('Tối · T2 08/12')).toBeTruthy();
    expect(screen.getByText('Thịt kho', { exact: true })).toBeTruthy();
    expect(screen.getByLabelText('Ngày').props.value).toBe('08/12/2025');
    expect(screen.getByRole('button', { name: 'Tối' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByText('Với 4 khẩu phần: thiếu Thịt ba chỉ 125 g.')).toBeTruthy();
  });

  it('lưu chỉ gửi trường đã đổi kèm version (If-Match), MSG10 và quay lại', async () => {
    await setup();
    await screen.findByText('Sửa món');
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng khẩu phần' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Trưa' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(plan.updateMeal).toHaveBeenCalledWith('s1', expect.objectContaining({ id: 'b', version: 2 }), { mealSlot: 'lunch', servings: 5 }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    expect(router.back).toHaveBeenCalled();
  });

  it('C4a: đổi sang ngày ngoài cửa sổ hiện MSG28 dưới ô ngày, không gọi API', async () => {
    await setup();
    await screen.findByText('Sửa món');
    await fireEvent.changeText(screen.getByLabelText('Ngày'), '20/03/2026');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới.')).toBeTruthy();
    expect(plan.updateMeal).not.toHaveBeenCalled();
  });

  it('đổi món chọn công thức khác', async () => {
    await setup();
    await screen.findByText('Sửa món');
    await fireEvent.press(screen.getByRole('button', { name: 'Món' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cá kho' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(plan.updateMeal).toHaveBeenCalledWith('s1', expect.anything(), { recipeId: 'r2' }));
  });

  it('409 hiện MSG35 trong màn và giữ dữ liệu', async () => {
    plan.updateMeal.mockRejectedValueOnce(new ApiError({ kind: 'http', status: 409, message: 'x' }));
    await setup();
    await screen.findByText('Sửa món');
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng khẩu phần' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await screen.findByText('Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục.');
  });

  it('"Xóa khỏi lịch" xóa, quay lại và có toast Hoàn tác', async () => {
    await setup();
    await screen.findByText('Sửa món');
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa khỏi lịch' }));
    await waitFor(() => expect(plan.deleteMeal).toHaveBeenCalledWith('s1', 'b'));
    expect(router.back).toHaveBeenCalled();
    expect(useToastStore.getState().action?.label).toBe('Hoàn tác');
  });

  it('món tự do sửa tên; món Đã nấu bị chặn', async () => {
    await setup({ ...base, recipeId: null, name: 'Ăn ngoài' });
    await screen.findByText('Sửa món');
    expect(screen.getByLabelText('Tên món tự do').props.value).toBe('Ăn ngoài');
    await fireEvent.changeText(screen.getByLabelText('Tên món tự do'), 'Ăn nhà hàng');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(plan.updateMeal).toHaveBeenCalledWith('s1', expect.anything(), { name: 'Ăn nhà hàng' }));
  });

  it('món Đã nấu: báo không sửa được và quay lại', async () => {
    await setup({ ...base, status: 'cooked' });
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(useToastStore.getState().message).toBe('Món đã nấu không thể sửa hoặc xóa.');
  });
});
