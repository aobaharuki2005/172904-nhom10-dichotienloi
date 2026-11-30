import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RecipeSuggestions from '@/app/recipe-suggestions';
import { ApiError } from '@/api/errors';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useLocalSearchParams: jest.fn(), useFocusEffect: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/groups/queries', () => ({ useSpaceDetail: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ useFoodDirectory: jest.fn(), useCatalog: jest.fn() }));
jest.mock('@/features/recipes/queries', () => ({ useRecipes: jest.fn() }));
jest.mock('@/features/plan/queries', () => ({ useSuggestions: jest.fn() }));
jest.mock('@/features/plan/AddToPlanSheet', () => {
  const { Text } = require('react-native');
  const React = require('react');
  return { AddToPlanSheet: ({ visible, recipe }: any) => (visible ? React.createElement(Text, null, `PLAN:${recipe?.name}`) : null) };
});
jest.mock('@/features/recipes/MissingSheet', () => {
  const { Text } = require('react-native');
  const React = require('react');
  return { MissingSheet: ({ recipe, servings }: any) => React.createElement(Text, null, `MISSING:${recipe.name}:${servings}`) };
});
jest.mock('@/features/recipes/recipes', () => ({ ...jest.requireActual('@/features/recipes/recipes'), fetchRecipe: jest.fn() }));

const { router, useLocalSearchParams } = jest.requireMock('expo-router');
const pq = jest.requireMock('@/features/plan/queries');
const rq = jest.requireMock('@/features/recipes/queries');
const rc = jest.requireMock('@/features/recipes/recipes');
const home = jest.requireMock('@/features/home/queries');
const groups = jest.requireMock('@/features/groups/queries');
const cq = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const rec = (id: string, name: string, cookMinutes = 30) => ({ id, name, cookMinutes, servings: 2, mealSlot: 'dinner', ingredients: [{ foodId: 'f1' }], imageObjectId: '' });
const result = (fallback: string, items: any[]) => ({ data: { items, meta: { fallback, theta: 0.6 } }, isLoading: false, isError: false, refetch: jest.fn() });
const normal = [
  { recipe: rec('r1', 'Canh chua cá lóc'), missing: [{ foodId: 'm', name: 'Me' }], expiringUsed: [{ foodId: 'c', name: 'Cá lóc', daysLeft: 1 }, { foodId: 'd', name: 'Cà chua' }] },
  { recipe: rec('r2', 'Trứng xào cà chua', 15), missing: [], expiringUsed: [] },
];

async function setup() {
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><RecipeSuggestions /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useLocalSearchParams.mockReturnValue({});
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', kind: 'family', name: 'Nhóm Gia đình' } });
  groups.useSpaceDetail.mockReturnValue({ data: { members: [{}, {}, {}] } });
  cq.useFoodDirectory.mockReturnValue({ data: { f1: { id: 'f1', name: 'Cá basa' } } });
  rq.useRecipes.mockReturnValue({ data: [] });
  pq.useSuggestions.mockReturnValue(result('none', normal));
});

describe('UC18 · 02 Gợi ý món ăn', () => {
  it('thẻ món: nhãn Đủ/Thiếu, chip thực phẩm sắp hết hạn, nhãn bộ lọc mặc định', async () => {
    await setup();
    expect(screen.getByText('Từ thực phẩm sẵn có · Nhóm Gia đình')).toBeTruthy();
    expect(screen.getByText('Tất cả bữa · 3 khẩu phần')).toBeTruthy();
    expect(screen.getByText('Thiếu 1 nguyên liệu')).toBeTruthy();
    expect(screen.getByText('Cá lóc · Còn 1 ngày')).toBeTruthy();
    expect(screen.getByText('Cà chua · Hết hạn hôm nay')).toBeTruthy();
    expect(screen.getByText('30 phút · Dùng cá lóc, cà chua')).toBeTruthy();
    expect(screen.getByText('Đủ nguyên liệu')).toBeTruthy();
  });

  it('"Thêm vào lịch" mở sheet UC18 · 03 và "Xem công thức" mở chi tiết', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm Canh chua cá lóc vào lịch' }));
    expect(screen.getByText('PLAN:Canh chua cá lóc')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xem công thức Trứng xào cà chua' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 'r2' } });
  });

  it('bộ lọc: chọn Tối và khẩu phần 4 rồi Áp dụng gọi lại M05 với tham số mới', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Bộ lọc' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tối' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng khẩu phần' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(pq.useSuggestions).toHaveBeenLastCalledWith({ mealSlot: 'dinner', servings: 4 });
    expect(screen.getByText('Bữa tối · 4 khẩu phần')).toBeTruthy();
  });

  it('mở từ ô bữa: lọc sẵn theo bữa và ngày truyền vào', async () => {
    useLocalSearchParams.mockReturnValue({ date: '2025-12-12', mealSlot: 'lunch' });
    await setup();
    expect(pq.useSuggestions).toHaveBeenCalledWith({ mealSlot: 'lunch', servings: 3, date: '2025-12-12' });
  });

  it('E02 (MSG31): banner, chip tên món thiếu duy nhất và "Thêm phần thiếu vào danh sách" mở MissingSheet', async () => {
    pq.useSuggestions.mockReturnValue(result('below_threshold', [{ recipe: rec('r2', 'Trứng xào cà chua', 15), missing: [{ foodId: 'c', name: 'Cà chua' }], expiringUsed: [] }]));
    rc.fetchRecipe.mockResolvedValue({ ...rec('r2', 'Trứng xào cà chua'), comparison: [] });
    await setup();
    expect(screen.getByText('Chưa có món nào phù hợp với thực phẩm hiện có. Dưới đây là các món gần đủ nguyên liệu nhất.')).toBeTruthy();
    expect(screen.getByText('Thiếu 1 nguyên liệu: Cà chua')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm phần thiếu của Trứng xào cà chua vào danh sách' }));
    await screen.findByText('MISSING:Trứng xào cà chua:3');
    expect(rc.fetchRecipe).toHaveBeenCalledWith('s1', 'r2', 3);
  });

  it('E01: tủ trống hiện câu nhắc, "Thêm thực phẩm" và công thức mẫu phổ biến', async () => {
    pq.useSuggestions.mockReturnValue(result('empty_pantry', []));
    rq.useRecipes.mockReturnValue({ data: [rec('t1', 'Cá kho', 45)] });
    await setup();
    expect(screen.getByText('Tủ lạnh đang trống. Thêm thực phẩm để nhận gợi ý phù hợp hơn.')).toBeTruthy();
    expect(screen.getByText('Công thức mẫu phổ biến')).toBeTruthy();
    expect(screen.getByText('45 phút · Cá basa')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm thực phẩm' }));
    expect(router.push).toHaveBeenCalledWith('/pantry-add');
    await fireEvent.press(screen.getByRole('button', { name: 'Cá kho' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 't1' } });
  });

  it('E01: chưa có công thức mẫu thì báo thay vì để trống', async () => {
    pq.useSuggestions.mockReturnValue(result('empty_pantry', []));
    await setup();
    expect(screen.getByText('Chưa có công thức mẫu nào.')).toBeTruthy();
  });

  it('mất kết nối hiện MSG33 kèm Thử lại; khẩu phần không tính được hiện chữ riêng', async () => {
    const refetch = jest.fn();
    pq.useSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: true, error: new ApiError({ kind: 'network', message: 'x' }), refetch });
    await setup();
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Thử lại'));
    expect(refetch).toHaveBeenCalled();
  });

  it('khẩu phần không biểu diễn chính xác (400 mã 2002)', async () => {
    pq.useSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: true, error: new ApiError({ kind: 'http', status: 400, code: 2002, message: 'x' }), refetch: jest.fn() });
    await setup();
    expect(screen.getByText('Số khẩu phần này không tính được chính xác cho một số công thức. Hãy chọn số khẩu phần khác.')).toBeTruthy();
  });
});
