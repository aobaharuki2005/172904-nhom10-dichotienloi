import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MissingSheet } from '@/features/recipes/MissingSheet';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({
  useCatalog: jest.fn(),
  unitName: () => 'g',
  useFoodSuggest: jest.fn(() => ({ data: [] })),
}));
jest.mock('@/features/shopping/queries', () => ({ useShoppingLists: jest.fn() }));
jest.mock('@/features/recipes/recipes', () => ({ ...jest.requireActual('@/features/recipes/recipes'), previewMissing: jest.fn(), confirmMissing: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const rc = jest.requireMock('@/features/recipes/recipes');
const home = jest.requireMock('@/features/home/queries');
const sq = jest.requireMock('@/features/shopping/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const catalog = { categories: [], locations: [], units: [{ id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true }, { id: 'u-qua', name: 'quả', dimension: 'count', factorToBase: 1, isBase: true }] };
const recipe: any = {
  id: 'r1', name: 'Canh chua cá lóc', servings: 2,
  ingredients: [
    { foodId: 'f2', unitId: 'u-g', quantity: 30, optional: false },
    { foodId: 'f3', unitId: 'u-g', quantity: 100, optional: true },
    { foodId: 'f5', unitId: 'u-g', quantity: 200, optional: false },
  ],
  comparison: [
    { foodId: 'f2', unitId: 'u-g', required: 30, available: 0, shortQty: 30, optional: false, dimension: 'mass' },
    { foodId: 'f3', unitId: 'u-g', required: 100, available: 0, shortQty: 100, optional: true, dimension: 'mass' },
    { foodId: 'f5', unitId: 'u-qua', required: 200, available: 1, shortQty: 0, optional: false, dimension: 'count' },
  ],
};
const names = { f2: 'Me', f3: 'Giá đỗ', f5: 'Nước dừa' };
const preview = { lines: [{ foodId: 'f2', name: 'Me', shortQty: 30, unitId: 'u-g', neededBy: '2025-12-10', meals: [] }, { foodId: 'f3', name: 'Giá đỗ', shortQty: 100, unitId: 'u-g', neededBy: '2025-12-10', meals: [] }] };

async function setup(allowPantryImport = false) {
  const onClose = jest.fn();
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><MissingSheet visible recipe={recipe} servings={4} names={names} allowPantryImport={allowPantryImport} onClose={onClose} /></QueryClientProvider></SafeAreaProvider>);
  return { onClose };
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null, action: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  jest.requireMock('@/features/catalog/queries').useCatalog.mockReturnValue({ data: catalog });
  sq.useShoppingLists.mockReturnValue({ data: [{ id: 'l1', name: 'Chợ đầu tuần', plannedDate: '2025-12-08', status: 'shopping' }], refetch: jest.fn() });
  rc.previewMissing.mockResolvedValue(preview);
  rc.confirmMissing.mockResolvedValue({ listId: 'l1' });
});

describe('UC10 · B2 thêm phần thiếu từ công thức', () => {
  it('chọn sẵn nguyên liệu bắt buộc, tùy chọn không chọn sẵn, danh sách đích mặc định', async () => {
    await setup();
    await screen.findByText('Thêm phần thiếu (4 khẩu phần)');
    await screen.findByText('Me');
    expect(screen.getByText('Cần mua 30 g · Không có trong tủ')).toBeTruthy();
    expect(screen.getByText('Cần mua 100 g · Tùy chọn, không chọn sẵn')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Me' }).props.accessibilityState.checked).toBe(true);
    expect(screen.getByRole('checkbox', { name: 'Giá đỗ (tùy chọn)' }).props.accessibilityState.checked).toBe(false);
    expect(screen.getByText('Chợ đầu tuần · Hôm nay')).toBeTruthy();
  });

  it('mở phiếu nhập kho với nguyên liệu và lượng thiếu đã điền', async () => {
    const { onClose } = await setup(true);
    await fireEvent.press(await screen.findByRole('button', { name: 'Nhập Me vào kho' }));
    expect(onClose).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/pantry-add',
      params: { foodId: 'f2', unitId: 'u-g', quantity: '30.00', sourceSpaceId: 's1' },
    });
    expect(rc.confirmMissing).not.toHaveBeenCalled();
  });

  it('E03b: nguyên liệu khác nhóm đơn vị báo chưa xác định, không được thêm', async () => {
    await setup();
    await screen.findByText('Nước dừa');
    expect(screen.getByText('Chưa xác định được lượng thiếu (đơn vị không quy đổi được)')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(rc.confirmMissing).toHaveBeenCalledWith('s1', 'r1', 4, [{ foodId: 'f2', unitId: 'u-g', quantity: '30.00' }], { listId: 'l1' }));
  });

  it('thêm xong: toast MSG10 kèm "Mở danh sách" và đóng sheet', async () => {
    const { onClose } = await setup();
    await screen.findByText('Me');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    useToastStore.getState().action!.onPress();
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-list', params: { id: 'l1' } });
  });

  it('chưa có danh sách nào: tạo danh sách mới hôm nay và mở danh sách đó (B2a)', async () => {
    sq.useShoppingLists.mockReturnValue({ data: [], refetch: jest.fn() });
    rc.confirmMissing.mockResolvedValue({ listId: 'n1' });
    await setup();
    await screen.findByText('Me');
    expect(screen.getByText('Tạo danh sách mới · 08/12/2025')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(rc.confirmMissing).toHaveBeenCalledWith('s1', 'r1', 4, expect.any(Array), { plannedDate: '2025-12-08', name: 'Mua cho Canh chua cá lóc' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-list', params: { id: 'n1' } });
  });

  it('bỏ chọn hết thì nút Thêm bị khóa', async () => {
    await setup();
    await screen.findByText('Me');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Me' }));
    expect(screen.getByRole('button', { name: 'Thêm' }).props.accessibilityState.disabled).toBe(true);
  });

  it('MSG15: không thiếu gì thì đóng sheet và báo tủ đã đủ', async () => {
    rc.previewMissing.mockResolvedValue({});
    const r2 = { ...recipe, comparison: recipe.comparison.map((c: any) => ({ ...c, shortQty: 0, available: 999, dimension: 'mass' })) };
    const onClose = jest.fn();
    await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><MissingSheet visible recipe={r2} servings={4} names={names} onClose={onClose} /></QueryClientProvider></SafeAreaProvider>);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(useToastStore.getState().message).toBe('Tủ lạnh đã có đủ nguyên liệu cho các bữa ăn đã chọn.');
  });
});
