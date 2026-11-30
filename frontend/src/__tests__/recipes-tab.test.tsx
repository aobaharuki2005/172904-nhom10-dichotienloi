import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RecipesTab } from '@/features/recipes/RecipesTab';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));
jest.mock('@/features/home/TabHeader', () => ({ TabHeader: () => null }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/recipes/queries', () => ({ useRecipes: jest.fn(), useFavoriteIds: jest.fn(), useInvalidateRecipes: jest.fn() }));
jest.mock('@/features/recipes/recipes', () => ({ ...jest.requireActual('@/features/recipes/recipes'), setFavorite: jest.fn(), copyRecipe: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const rq = jest.requireMock('@/features/recipes/queries');
const rc = jest.requireMock('@/features/recipes/recipes');
const home = jest.requireMock('@/features/home/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const mine = [
  { id: 'r1', name: 'Canh chua cá lóc', cookMinutes: 30, servings: 2, imageObjectId: null },
  { id: 'r2', name: 'Trứng xào cà chua', cookMinutes: 15, servings: 2, imageObjectId: null },
];
const templates = [{ id: 't1', name: 'Cá kho', cookMinutes: 45, servings: 2, imageObjectId: null }];

async function setup(bySource: Record<string, any> = {}) {
  rq.useRecipes.mockImplementation((source: string) => ({ data: bySource[source] ?? (source === 'space' ? mine : source === 'template' ? templates : []), isLoading: false, isError: false, refetch: jest.fn() }));
  rq.useFavoriteIds.mockReturnValue({ ids: new Set(['r2']), refetch: jest.fn() });
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><RecipesTab /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  rq.useInvalidateRecipes.mockReturnValue(jest.fn().mockResolvedValue(undefined));
  rc.setFavorite.mockResolvedValue(undefined);
});

describe('UC15 · 01 Bộ sưu tập công thức', () => {
  it('hiện thẻ công thức, tim đúng trạng thái và hàng Tạo công thức', async () => {
    await setup();
    expect(screen.getByText('Canh chua cá lóc')).toBeTruthy();
    expect(screen.getByText('30 phút · 2 khẩu phần')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Yêu thích Canh chua cá lóc' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bỏ yêu thích Trứng xào cà chua' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo công thức' }));
    expect(router.push).toHaveBeenCalledWith('/recipe-form');
  });

  it('B: chạm tim gọi R06, hiện MSG10 ngay', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Yêu thích Canh chua cá lóc' }));
    await waitFor(() => expect(rc.setFavorite).toHaveBeenCalledWith('r1', true));
    await waitFor(() => expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.'));
  });

  it('lỗi mạng khi chạm tim hoàn lại tim và hiện MSG33', async () => {
    rc.setFavorite.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Yêu thích Canh chua cá lóc' }));
    await waitFor(() => expect(useToastStore.getState().message).toMatch(/Không thể kết nối tới máy chủ/));
    expect(screen.getByRole('button', { name: 'Yêu thích Canh chua cá lóc' })).toBeTruthy();
  });

  it('E03: công thức mẫu chỉ có Sao chép; sao chép mở form sửa bản riêng', async () => {
    rc.copyRecipe.mockResolvedValue({ id: 'new1' });
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Công thức mẫu' }));
    expect(screen.queryByRole('button', { name: 'Tạo công thức' })).toBeNull();
    expect(screen.getAllByText('Công thức mẫu').length).toBeGreaterThan(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Sao chép Cá kho' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-form', params: { id: 'new1' } }));
  });

  it('chạm thẻ mở chi tiết; Yêu thích rỗng hiện câu hướng dẫn', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trứng xào cà chua' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 'r2' } });
    await fireEvent.press(screen.getByRole('tab', { name: 'Yêu thích' }));
    expect(screen.getByText('Chưa có công thức yêu thích. Chạm ♡ ở một công thức để thêm vào đây.')).toBeTruthy();
  });

  it('mất kết nối hiện MSG33 và Thử lại', async () => {
    const refetch = jest.fn();
    rq.useRecipes.mockReturnValue({ data: undefined, isLoading: false, isError: true, refetch });
    rq.useFavoriteIds.mockReturnValue({ ids: new Set(), refetch: jest.fn() });
    await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><RecipesTab /></QueryClientProvider></SafeAreaProvider>);
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Thử lại'));
    expect(refetch).toHaveBeenCalled();
  });
});
