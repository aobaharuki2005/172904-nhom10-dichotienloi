import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import StockItems from '@/app/stock-items';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissAll: jest.fn() }, useLocalSearchParams: () => ({ listId: 'l1' }) }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors'), api: { get: jest.fn() } }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn(), useFoodSuggest: jest.fn() }));
jest.mock('@/features/shopping/queries', () => ({ useShoppingList: jest.fn() }));
jest.mock('@/features/fridge/stock', () => ({ ...jest.requireActual('@/features/fridge/stock'), stockItems: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const { api } = jest.requireMock('@/api');
const stock = jest.requireMock('@/features/fridge/stock');
const home = jest.requireMock('@/features/home/queries');
const catalogQ = jest.requireMock('@/features/catalog/queries');
const shoppingQ = jest.requireMock('@/features/shopping/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = { categories: [], locations: [], units: [{ id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false }, { id: 'u-bo', name: 'bó', dimension: 'count', factorToBase: 1, isBase: true }] };

const tomato = { id: 'i1', name: 'Cà chua', foodId: 'f-tomato', unitId: 'u-kg', quantity: 1, actualQuantity: null, unitPrice: 25000, purchasedAt: '2025-12-08T03:00:00Z', status: 'purchased' };
const veg = { id: 'i2', name: 'Rau thơm các loại', foodId: null, unitId: 'u-bo', quantity: 1, actualQuantity: null, unitPrice: null, purchasedAt: '2025-12-08T03:00:00Z', status: 'purchased' };
const tomatoFood = { id: 'f-tomato', name: 'Cà chua', type: 'food', categoryId: 'c1', unitId: 'u-kg', defaultLocation: 'crisper', shelfLives: { crisper: 7, chill: 3 } };

function setup(items: any[]) {
  shoppingQ.useShoppingList.mockReturnValue({ data: { list: { id: 'l1', name: 'Đi chợ cuối tuần' }, items }, isLoading: false, isError: false });
  return render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><StockItems /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', name: 'Nhóm Gia đình', kind: 'family' }, spaces: [] });
  catalogQ.useCatalog.mockReturnValue({ data: catalog });
  catalogQ.useFoodSuggest.mockReturnValue({ data: [] });
  (api.get as jest.Mock).mockResolvedValue({ data: { items: [tomatoFood] } });
  stock.stockItems.mockResolvedValue([{ itemId: 'i1', outcome: 'stocked', lotId: 'lot1', expiresOn: '2025-12-15', expiryState: 'fresh' }]);
});

describe('UC11 · A Cất mặt hàng đã mua vào tủ', () => {
  it('A2: điền sẵn vị trí và hạn đề xuất', async () => {
    await setup([tomato]);
    await screen.findByText('Cà chua · 1 kg');
    expect(screen.getByText('Ngăn rau củ')).toBeTruthy();
    expect(screen.getByLabelText('Hạn dùng Cà chua').props.value).toBe('15/12/2025');
    expect(screen.getByText('Mua 08/12/2025 · 25.000 ₫')).toBeTruthy();
  });

  it('E02: đổi vị trí tính lại hạn', async () => {
    await setup([tomato]);
    await screen.findByText('Cà chua · 1 kg');
    await fireEvent.press(screen.getByRole('button', { name: 'Vị trí Cà chua' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ngăn mát' }));
    expect(screen.getByLabelText('Hạn dùng Cà chua').props.value).toBe('11/12/2025');
  });

  it('E03: hạn trước ngày mua hiện MSG14 và không gọi API', async () => {
    await setup([tomato]);
    await screen.findByText('Cà chua · 1 kg');
    await fireEvent.changeText(screen.getByLabelText('Hạn dùng Cà chua'), '01/12/2025');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(screen.getByText('Ngày hết hạn không được trước ngày mua.')).toBeTruthy();
    expect(stock.stockItems).not.toHaveBeenCalled();
  });

  it('A3: xác nhận thành công hiện kết quả, MSG10 và lối tắt tới Tủ lạnh', async () => {
    await setup([tomato]);
    await screen.findByText('Cà chua · 1 kg');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByText('Đã cất vào tủ lạnh');
    expect(screen.getByText('1 lô mới · Nhóm Gia đình')).toBeTruthy();
    expect(screen.getByText('Ngăn rau củ · HSD 15/12/2025')).toBeTruthy();
    expect(screen.getByTestId('stock-icon-i1')).toBeTruthy();
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    await fireEvent.press(screen.getByRole('button', { name: 'Xem tủ lạnh' }));
    expect(router.replace).toHaveBeenCalledWith('/(app)/fridge');
  });

  it('E01: tên tự do chặn xác nhận tới khi bỏ qua; bỏ qua giảm số mặt hàng', async () => {
    await setup([veg, tomato]);
    await screen.findByText('Rau thơm các loại · 1 bó');
    expect(screen.getByText('Mặt hàng chưa thuộc danh mục thực phẩm. Chọn thực phẩm tương ứng hoặc bỏ qua mặt hàng này.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(stock.stockItems).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ qua' }));
    expect(screen.getByText('1 mặt hàng · Đi chợ cuối tuần')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(stock.stockItems).toHaveBeenCalled());
    expect(stock.stockItems.mock.calls[0][1].map((d: any) => d.itemId)).toEqual(['i1']);
  });

  it('E04: đã nhập tủ từ thiết bị khác hiện chip "Đã có trong tủ" và ghi chú', async () => {
    stock.stockItems.mockResolvedValue([{ itemId: 'i1', outcome: 'already_stocked', lotId: 'lot1', expiresOn: '2025-12-15', expiryState: 'fresh' }]);
    await setup([tomato]);
    await screen.findByText('Cà chua · 1 kg');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByText('Đã có trong tủ');
    expect(screen.getByText('Mặt hàng này đã được cất vào tủ trước đó – không tạo lô thứ hai.')).toBeTruthy();
  });

  it('làm mới nền thất bại khi đã có dữ liệu vẫn giữ các dòng rà soát', async () => {
    shoppingQ.useShoppingList.mockReturnValue({ data: { list: { id: 'l1', name: 'Đi chợ cuối tuần' }, items: [tomato] }, isLoading: false, isError: true, refetch: jest.fn() });
    await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><StockItems /></QueryClientProvider></SafeAreaProvider>);
    await screen.findByText('Cà chua · 1 kg');
    expect(screen.getByRole('button', { name: 'Xác nhận' })).toBeTruthy();
  });

  it('mất kết nối giữ dòng, hiện MSG33 và Thử lại', async () => {
    stock.stockItems.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup([tomato]);
    await screen.findByText('Cà chua · 1 kg');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await screen.findByText('Đã cất vào tủ lạnh');
  });
});
