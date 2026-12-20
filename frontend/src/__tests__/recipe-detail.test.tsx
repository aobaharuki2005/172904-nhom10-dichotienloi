import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RecipeDetail from '@/app/recipe-detail';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), canGoBack: jest.fn(), replace: jest.fn() }, useLocalSearchParams: () => ({ id: 'r1' }) }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ useCatalog: jest.fn(), useFoodDirectory: jest.fn() }));
jest.mock('@/features/fridge/queries', () => ({ useExpiringLots: jest.fn() }));
jest.mock('@/features/plan/plan', () => ({ ...jest.requireActual('@/features/plan/plan'), addMeal: jest.fn().mockResolvedValue({ id: 'today-meal' }) }));
jest.mock('@/features/plan/queries', () => ({ useMeals: jest.fn() }));
jest.mock('@/features/plan/AddToPlanSheet', () => {
  const { Text } = require('react-native');
  const React = require('react');
  return { AddToPlanSheet: ({ visible }: any) => (visible ? React.createElement(Text, null, 'SHEET_OPEN') : null) };
});
jest.mock('@/features/recipes/queries', () => ({ useRecipe: jest.fn(), useFavoriteIds: jest.fn(), useInvalidateRecipes: jest.fn() }));
jest.mock('@/features/recipes/recipes', () => ({ ...jest.requireActual('@/features/recipes/recipes'), deleteRecipe: jest.fn(), setFavorite: jest.fn(), copyRecipe: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const rq = jest.requireMock('@/features/recipes/queries');
const rc = jest.requireMock('@/features/recipes/recipes');
const home = jest.requireMock('@/features/home/queries');
const cq = jest.requireMock('@/features/catalog/queries');
const fq = jest.requireMock('@/features/fridge/queries');
const pq = jest.requireMock('@/features/plan/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const catalog = { categories: [], locations: [], units: [{ id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1000 / 1000, isBase: true }] };
const dir = { f1: { id: 'f1', name: 'Cá lóc' }, f2: { id: 'f2', name: 'Me' }, f3: { id: 'f3', name: 'Giá đỗ' }, f4: { id: 'f4', name: 'Dứa' } };
const recipe = (o: any = {}) => ({
  id: 'r1', name: 'Canh chua cá lóc', servings: 2, kind: 'space', mealSlot: 'lunch', cookMinutes: 30, notes: '', imageObjectId: '', version: 1,
  steps: ['Làm sạch cá lóc.', 'Đun sôi nước với me.'],
  ingredients: [
    { foodId: 'f1', unitId: 'u-g', quantity: 500, optional: false },
    { foodId: 'f4', unitId: 'u-g', quantity: 300, optional: false },
    { foodId: 'f2', unitId: 'u-g', quantity: 30, optional: false },
    { foodId: 'f3', unitId: 'u-g', quantity: 100, optional: true },
  ],
  comparison: [
    { foodId: 'f1', unitId: 'u-g', required: 500, available: 1000, shortQty: 0, optional: false, dimension: 'mass' },
    { foodId: 'f4', unitId: 'u-g', required: 300, available: 50, shortQty: 250, optional: false, dimension: 'mass' },
    { foodId: 'f2', unitId: 'u-g', required: 30, available: 0, shortQty: 30, optional: false, dimension: 'mass' },
    { foodId: 'f3', unitId: 'u-g', required: 100, available: 0, shortQty: 100, optional: true, dimension: 'mass' },
  ],
  ...o,
});

async function setup(r: any = recipe(), meals: any[] = []) {
  rq.useRecipe.mockReturnValue({ data: r, isError: false, refetch: jest.fn() });
  pq.useMeals.mockReturnValue({ data: meals });
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><RecipeDetail /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  router.canGoBack.mockReturnValue(true);
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  cq.useCatalog.mockReturnValue({ data: catalog });
  cq.useFoodDirectory.mockReturnValue({ data: dir });
  fq.useExpiringLots.mockReturnValue({ data: { lots: [{ foodId: 'f1', expiryState: 'expiring', expiresOn: '2025-12-09' }] } });
  rq.useFavoriteIds.mockReturnValue({ ids: new Set() });
  rq.useInvalidateRecipes.mockReturnValue(jest.fn().mockResolvedValue(undefined));
  rc.deleteRecipe.mockResolvedValue(undefined);
});

describe('UC16 · 01 Chi tiết công thức', () => {
  it('returns to the previous screen when history exists', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('returns to recipes when a deep link has no history', async () => {
    router.canGoBack.mockReturnValue(false);
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(router.replace).toHaveBeenCalledWith('/(app)/recipes');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('hiện tên, dòng thông tin, nguyên liệu với chip Đủ/Thiếu/Không có và ghi chú sắp hết hạn', async () => {
    await setup();
    expect(screen.getByText('Canh chua cá lóc')).toBeTruthy();
    expect(screen.getByText('30 phút · Bữa trưa · Khẩu phần chuẩn 2')).toBeTruthy();
    expect(screen.getByText('Cá lóc')).toBeTruthy();
    expect(screen.getByText('Đủ')).toBeTruthy();
    expect(screen.getByText('Thiếu 250 g')).toBeTruthy();
    expect(screen.getAllByText('Không có')).toHaveLength(2);
    expect(screen.getByText('Giá đỗ (tùy chọn)')).toBeTruthy();
    expect(screen.getByText('Sắp hết hạn · Còn 1 ngày')).toBeTruthy();
    expect(screen.getByText('Làm sạch cá lóc.')).toBeTruthy();
  });

  it('"Thêm vào lịch" mở sheet UC18 · 03', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm vào lịch' }));
    expect(screen.getByText('SHEET_OPEN')).toBeTruthy();
  });

  it('UC19: tạo món hôm nay để xác nhận khi chưa có món trong lịch', async () => {
    await setup(recipe(), [{ id: 'f', recipeId: 'r1', status: 'planned', date: '2025-12-09', mealSlot: 'dinner', servings: 2 }]);
    await fireEvent.press(screen.getByRole('button', { name: 'Đã nấu' }));
    expect(screen.getByText('Xác nhận món nấu hôm nay?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(jest.requireMock('@/features/plan/plan').addMeal).toHaveBeenCalledWith('s1', { recipeId: 'r1', date: '2025-12-08', mealSlot: 'lunch', servings: 2 }, expect.any(String));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/cook', params: { mealId: 'today-meal' } });
  });

  it('UC19: một món nấu được thì mở thẳng màn xác nhận; nhiều món thì chọn món trước', async () => {
    const one = { id: 'm1', recipeId: 'r1', status: 'planned', date: '2025-12-08', mealSlot: 'lunch', servings: 3 };
    await setup(recipe(), [one]);
    await fireEvent.press(screen.getByRole('button', { name: 'Đã nấu' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/cook', params: { mealId: 'm1' } });
  });

  it('UC19: nhiều món nấu được hiện danh sách chọn, mới nhất trước', async () => {
    const a = { id: 'm1', recipeId: 'r1', status: 'planned', date: '2025-12-08', mealSlot: 'lunch', servings: 3 };
    const b = { id: 'm2', recipeId: 'r1', status: 'planned', date: '2025-12-06', mealSlot: 'dinner', servings: 2 };
    await setup(recipe(), [b, a]);
    await fireEvent.press(screen.getByRole('button', { name: 'Đã nấu' }));
    expect(screen.getByText('Chọn món đã nấu')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tối T7 06/12 · 2 khẩu phần' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/cook', params: { mealId: 'm2' } });
  });

  it('đổi khẩu phần truyền servings mới cho R03', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng khẩu phần' }));
    expect(rq.useRecipe).toHaveBeenLastCalledWith('r1', 3);
  });

  it('menu ⋮: Sửa mở form; Xóa hiện MSG19 nêu số món dự kiến rồi xóa', async () => {
    await setup(recipe(), [{ recipeId: 'r1', status: 'planned' }, { recipeId: 'r1', status: 'cooked' }, { recipeId: 'x', status: 'planned' }]);
    await fireEvent.press(screen.getByRole('button', { name: 'Thao tác công thức' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sửa' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-form', params: { id: 'r1' } });
    await fireEvent.press(screen.getByRole('button', { name: 'Thao tác công thức' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa' }));
    expect(screen.getByText('Xóa công thức?')).toBeTruthy();
    expect(screen.getByText('Bạn có chắc chắn muốn xóa công thức Canh chua cá lóc? 1 món dự kiến trong lịch sẽ chuyển thành món tự do.')).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Xóa' }).at(-1)!);
    await waitFor(() => expect(rc.deleteRecipe).toHaveBeenCalledWith('s1', 'r1'));
    expect(router.back).toHaveBeenCalled();
  });

  it('hiện chi phí tham khảo mỗi phần, tổng cho khẩu phần và ghi rõ thiếu giá', async () => {
    await setup(recipe({ estimatedCost: { total: 84000, perServing: 28000, pricedLines: 3, totalLines: 4, source: 'reference-vn-market' } }));
    expect(screen.getByText('Ước tính 28.000 ₫/phần · 84.000 ₫ cho 2 khẩu phần')).toBeTruthy();
    expect(screen.getByText('Giá tham khảo theo bảng giá nội bộ, không phải giá thực tế. Đã tính 3/4 nguyên liệu có giá.')).toBeTruthy();
  });

  it('đủ giá thì không hiện ghi chú thiếu giá; API không trả ước tính thì không hiện khối chi phí', async () => {
    await setup(recipe({ estimatedCost: { total: 50000, perServing: 25000, pricedLines: 2, totalLines: 2, source: 'reference-vn-market' } }));
    expect(screen.getByText('Ước tính 25.000 ₫/phần · 50.000 ₫ cho 2 khẩu phần')).toBeTruthy();
    expect(screen.getByText('Giá tham khảo theo bảng giá nội bộ, không phải giá thực tế.')).toBeTruthy();
  });

  it('API không trả ước tính thì không hiện khối chi phí', async () => {
    await setup();
    expect(screen.queryByText(/Ước tính/)).toBeNull();
  });

  it('E02b công thức mẫu: không có menu ⋮, có Sao chép thành bản riêng', async () => {
    rc.copyRecipe.mockResolvedValue({ id: 'n1' });
    await setup(recipe({ kind: 'template', name: 'Cá kho' }));
    expect(screen.queryByRole('button', { name: 'Thao tác công thức' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sao chép thành bản riêng' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/recipe-form', params: { id: 'n1' } }));
  });
});
