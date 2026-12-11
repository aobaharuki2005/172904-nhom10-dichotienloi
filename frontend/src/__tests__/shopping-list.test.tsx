import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ShoppingListScreen from '@/app/shopping-list';
import { ApiError } from '@/api/errors';
import * as shopping from '@/features/shopping/shopping';
import { useToastStore } from '@/state/toast';

const mockNav = { dispatch: jest.fn() };
const mockPrevent = jest.fn();
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ id: 'l1' }), useNavigation: () => mockNav, usePreventRemove: (...a: unknown[]) => mockPrevent(...a) }));
jest.mock('@/features/shopping/queries', () => ({ useShoppingList: jest.fn() }));
jest.mock('@/features/shopping/shopping', () => ({
  ...jest.requireActual('@/features/shopping/shopping'),
  addItem: jest.fn(), updateList: jest.fn(), deleteList: jest.fn(),
}));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn(), useProfile: jest.fn(() => ({ data: undefined })) }));
jest.mock('@/features/groups/queries', () => ({ useSpaceDetail: jest.fn(() => ({ data: undefined })) }));

const { router } = jest.requireMock('expo-router');
const shoppingQueries = jest.requireMock('@/features/shopping/queries');
const catalogQueries = jest.requireMock('@/features/catalog/queries');
const home = jest.requireMock('@/features/home/queries');

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = {
  units: [{ id: 'u-bo', name: 'bó', dimension: 'count' }, { id: 'u-kg', name: 'kg', dimension: 'mass' }],
};
const list = { id: 'l1', name: 'Chợ đầu tuần', plannedDate: '2025-12-08', status: 'shopping', notes: '', version: 3, totalCost: 10000 };

function item(over: Record<string, unknown>) {
  return { id: 'i-x', listId: 'l1', foodId: null, name: 'Mặt hàng', unitId: 'u-kg', dimension: 'mass', quantity: 1, actualQuantity: null, unitPrice: null, status: 'to_buy', assigneeId: null, purchasedBy: null, purchasedAt: null, lotId: null, notes: '', version: 1, ...over };
}

const items = [
  item({ id: 'i-rm', name: 'Rau muống', unitId: 'u-bo', quantity: 2, dimension: 'count' }),
  item({ id: 'i-tbc', name: 'Thịt ba chỉ', quantity: 0.8, status: 'purchased', unitPrice: 60000 }),
  item({ id: 'i-tr', name: 'Trứng gà', quantity: 10, unitId: 'u-bo', dimension: 'count', status: 'stocked', notes: 'Ngăn mát' }),
];

async function setup(opts: { list?: any; items?: any[]; status?: string; spaceKind?: 'personal' | 'family' } = {}) {
  home.useActiveSpace.mockReturnValue({
    spaceId: 's1',
    space: { id: 's1', kind: opts.spaceKind ?? 'family', name: 'Nhóm Gia đình', role: 'leader' },
    spaces: [],
  });
  catalogQueries.useCatalog.mockReturnValue({ data: catalog });
  shoppingQueries.useShoppingList.mockReturnValue({
    data: { list: opts.list ?? list, items: opts.items ?? items },
    isLoading: false, isError: false, refetch: jest.fn(),
  });
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><ShoppingListScreen /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => { jest.clearAllMocks(); useToastStore.setState({ message: null }); });

describe('UC08 · 03 Chi tiết danh sách', () => {
  it('hiện tên, tên không gian, ngày dự kiến, chip, tiến độ', async () => {
    await setup();
    expect(screen.getByText('Chợ đầu tuần')).toBeTruthy();
    expect(screen.getByText('Nhóm Gia đình')).toBeTruthy();
    expect(screen.getByText('Dự kiến mua: 08/12/2025')).toBeTruthy();
    expect(screen.getByText('Đang mua')).toBeTruthy();
    expect(screen.getByText('2/3 đã mua')).toBeTruthy();
  });

  it('ghi "Cá nhân" cho không gian cá nhân', async () => {
    await setup({ spaceKind: 'personal' });
    expect(screen.getByText('Cá nhân')).toBeTruthy();
  });

  it('dòng mặt hàng hiện lượng kèm đơn vị, chip "Đã có trong tủ" và giá đã mua', async () => {
    await setup();
    expect(screen.getByText('2 bó')).toBeTruthy();
    expect(screen.getByText('0,8 kg')).toBeTruthy();
    expect(screen.getByText('Đã có trong tủ')).toBeTruthy();
    expect(screen.getByText('Đã mua · 48.000 ₫')).toBeTruthy();
    expect(screen.getByText('Ngăn mát')).toBeTruthy();
  });

  it('mặt hàng chưa mua đứng trước mặt hàng đã mua', async () => {
    await setup();
    const names = screen.getAllByRole('button', { name: /Rau muống|Thịt ba chỉ|Trứng gà/ }).map((b) => b.props.accessibilityLabel);
    expect(names).toEqual(['Rau muống', 'Thịt ba chỉ', 'Trứng gà']);
  });

  it('danh sách trống hiện gợi ý thêm', async () => {
    await setup({ items: [] });
    expect(screen.getByText('Chưa có mặt hàng nào. Thêm nhanh hoặc chạm “Chi tiết”.')).toBeTruthy();
  });

  it('danh sách đã hoàn tất không hiện ô thêm nhanh', async () => {
    await setup({ list: { ...list, status: 'completed' } });
    expect(screen.queryByPlaceholderText('Thêm nhanh: vd. 2 bó rau muống')).toBeNull();
  });
});

describe('UC08 · 03 Thêm nhanh', () => {
  it('phân tích được: gọi addItem đúng tham số, toast MSG10, xóa ô nhập', async () => {
    (shopping.addItem as jest.Mock).mockResolvedValue(item({ id: 'i-new', name: 'Rau muống', unitId: 'u-bo', quantity: 2, dimension: 'count' }));
    await setup();
    await fireEvent.changeText(screen.getByPlaceholderText('Thêm nhanh: vd. 2 bó rau muống'), '2 bó rau muống');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(shopping.addItem).toHaveBeenCalledWith('s1', 'l1', { quantity: '2.00', unitId: 'u-bo', name: 'rau muống' }));
    await waitFor(() => expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.'));
    expect(screen.getByPlaceholderText('Thêm nhanh: vd. 2 bó rau muống')).toHaveProp('value', '');
  });

  it('gộp trùng: toast MSG11 với số lượng đã cộng dồn', async () => {
    (shopping.addItem as jest.Mock).mockResolvedValue(item({ id: 'i-tbc', name: 'Thịt ba chỉ', unitId: 'u-kg', quantity: 0.8, status: 'purchased' }));
    await setup();
    await fireEvent.changeText(screen.getByPlaceholderText('Thêm nhanh: vd. 2 bó rau muống'), '0,3 kg Thịt ba chỉ');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(useToastStore.getState().message).toBe('“Thịt ba chỉ” đã có trong danh sách, số lượng đã được cộng dồn thành 0,8 kg.'));
  });

  it('không phân tích được: chuyển sang màn thêm mặt hàng kèm tên, không gọi API', async () => {
    await setup();
    await fireEvent.changeText(screen.getByPlaceholderText('Thêm nhanh: vd. 2 bó rau muống'), 'Cá basa');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-item-add', params: { listId: 'l1', name: 'Cá basa' } });
    expect(shopping.addItem).not.toHaveBeenCalled();
  });

  it('nút Chi tiết mở màn thêm mặt hàng với listId', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Chi tiết' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-item-add', params: { listId: 'l1' } });
  });

  it('mất kết nối: hiện Banner MSG33 và giữ nguyên chữ đã nhập', async () => {
    (shopping.addItem as jest.Mock).mockRejectedValue(new ApiError({ kind: 'network', message: 'offline' }));
    await setup();
    await fireEvent.changeText(screen.getByPlaceholderText('Thêm nhanh: vd. 2 bó rau muống'), '2 bó rau muống');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    expect(await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    expect(screen.getByPlaceholderText('Thêm nhanh: vd. 2 bó rau muống')).toHaveProp('value', '2 bó rau muống');
  });
});

describe('UC08 · 03 Chạm mặt hàng', () => {
  it('mặt hàng đã nhập tủ: toast MSG32, không điều hướng', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trứng gà' }));
    expect(useToastStore.getState().message).toBe('Mặt hàng đã được cất vào tủ lạnh nên không thể sửa hoặc hoàn tác.');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('mặt hàng thường mở màn sửa với itemId', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Rau muống' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-item-add', params: { listId: 'l1', itemId: 'i-rm' } });
  });

  it('danh sách đã hoàn tất: chạm mặt hàng không làm gì', async () => {
    await setup({ list: { ...list, status: 'completed' } });
    await fireEvent.press(screen.getByRole('button', { name: 'Rau muống' }));
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('UC08 · 04b Menu ⋮', () => {
  it('đổi tên gọi updateList với version hiện tại', async () => {
    (shopping.updateList as jest.Mock).mockResolvedValue({ ...list, name: 'Chợ mới', version: 4 });
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trình đơn danh sách' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Đổi tên' }));
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách *'), 'Chợ mới');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(shopping.updateList).toHaveBeenCalledWith('s1', 'l1', 3, { name: 'Chợ mới' }));
    await waitFor(() => expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.'));
  });

  it('đổi ngày sang quá khứ bị chặn bằng MSG02, không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trình đơn danh sách' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Đổi ngày dự kiến mua' }));
    await fireEvent.changeText(screen.getByLabelText('Dự kiến mua *'), '01/01/2020');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Ngày dự kiến mua không hợp lệ: không được ở quá khứ.')).toBeTruthy();
    expect(shopping.updateList).not.toHaveBeenCalled();
  });

  it('danh sách đã hoàn tất không có trình đơn ⋮ (backend không cho xóa, chỉ xem và sao chép)', async () => {
    await setup({ list: { ...list, status: 'completed' } });
    expect(screen.queryByRole('button', { name: 'Trình đơn danh sách' })).toBeNull();
  });

  it('xóa qua hộp thoại gọi deleteList rồi quay lại', async () => {
    (shopping.deleteList as jest.Mock).mockResolvedValue(undefined);
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trình đơn danh sách' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa danh sách' }));
    expect(screen.getByText(/Bạn có chắc chắn muốn xóa danh sách “Chợ đầu tuần”\?/)).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Xóa danh sách' }).at(-1)!);
    await waitFor(() => expect(shopping.deleteList).toHaveBeenCalledWith('s1', 'l1'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
  });
});

describe('UC11 · rời danh sách Hoàn tất còn mặt hàng chưa cất (L6)', () => {
  const done = { ...list, status: 'completed' };
  const lastPrevent = () => mockPrevent.mock.calls.at(-1) as [boolean, (o: { data: { action: unknown } }) => void];

  it('chặn rời màn khi Hoàn tất còn mặt hàng đã mua chưa cất; hỏi "Cất vào tủ ngay?", "Cất vào tủ" mở màn rà soát', async () => {
    await setup({ list: done });
    expect(lastPrevent()[0]).toBe(true);
    await act(async () => lastPrevent()[1]({ data: { action: { type: 'GO_BACK' } } }));
    expect(await screen.findByText('Cất vào tủ ngay?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cất vào tủ' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/stock-items', params: { listId: 'l1' } });
  });

  it('"Để sau" bỏ chặn rồi thực hiện lại thao tác rời màn', async () => {
    await setup({ list: done });
    await act(async () => lastPrevent()[1]({ data: { action: { type: 'GO_BACK' } } }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Để sau' }));
    await waitFor(() => expect(mockNav.dispatch).toHaveBeenCalledWith({ type: 'GO_BACK' }));
    expect(lastPrevent()[0]).toBe(false);
  });

  it('không chặn khi đang mua hoặc khi mọi mặt hàng đã vào tủ', async () => {
    await setup();
    expect(lastPrevent()[0]).toBe(false);
    await setup({ list: done, items: [items[2]] });
    expect(lastPrevent()[0]).toBe(false);
  });
});
