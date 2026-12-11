import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ShoppingItemAdd from '@/app/shopping-item-add';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => mockParams }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors') }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({
  ...jest.requireActual('@/features/catalog/queries'),
  useCatalog: jest.fn(),
  useFoodSuggest: jest.fn(),
}));
jest.mock('@/features/shopping/queries', () => ({ useShoppingList: jest.fn() }));
jest.mock('@/features/shopping/shopping', () => ({
  ...jest.requireActual('@/features/shopping/shopping'),
  addItem: jest.fn(),
  patchItem: jest.fn(),
  deleteItem: jest.fn(),
}));

let mockParams: Record<string, string | undefined> = {};
const { router } = jest.requireMock('expo-router');
const shopping = jest.requireMock('@/features/shopping/shopping');
const home = jest.requireMock('@/features/home/queries');
const catalogQ = jest.requireMock('@/features/catalog/queries');
const shoppingQ = jest.requireMock('@/features/shopping/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const units = [
  { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true },
  { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
  { id: 'u-bo', name: 'bó', dimension: 'count', factorToBase: 1, isBase: true },
];
const catalog = { categories: [], units, locations: [] };
const MSG01 = 'Vui lòng nhập đầy đủ các trường bắt buộc.';
const MSG16 = 'Số lượng phải là số dương, tối đa hai chữ số thập phân.';
const MSG33 = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

const cached = {
  list: { id: 'l1', name: 'Chợ đầu tuần', plannedDate: '2025-12-08', status: 'shopping', notes: '', version: 1, totalCost: 0 },
  items: [] as any[],
};

function setup(list: Partial<typeof cached> = {}) {
  shoppingQ.useShoppingList.mockReturnValue({ data: { ...cached, ...list }, isLoading: false });
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><ShoppingItemAdd /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { listId: 'l1' };
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', name: 'Nhóm Gia đình', role: 'leader' }, spaces: [] });
  catalogQ.useCatalog.mockReturnValue({ data: catalog });
  catalogQ.useFoodSuggest.mockReturnValue({ data: [] });
  (shopping.addItem as jest.Mock).mockResolvedValue({ id: 'i-new', name: 'Me', unitId: 'u-kg', quantity: 30, version: 1 });
  (shopping.patchItem as jest.Mock).mockResolvedValue({});
  (shopping.deleteItem as jest.Mock).mockResolvedValue(undefined);
});

describe('UC08 · 04 Thêm mặt hàng', () => {
  it('hiện tiêu đề, tên danh sách và nút Lưu', async () => {
    await setup();
    expect(screen.getByText('Thêm mặt hàng')).toBeTruthy();
    expect(screen.getByText('Chợ đầu tuần')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Lưu' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Xóa mặt hàng' })).toBeNull();
  });

  it('E02: số lượng "0,555" hiện MSG16 dưới ô và không gọi API', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Thịt');
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '0,555');
    await fireEvent.press(screen.getByRole('button', { name: 'Đơn vị *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'kg' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText(MSG16)).toBeTruthy();
    expect(shopping.addItem).not.toHaveBeenCalled();
  });

  it('thiếu ô bắt buộc hiện MSG01 và không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getAllByText(MSG01).length).toBeGreaterThanOrEqual(2);
    expect(shopping.addItem).not.toHaveBeenCalled();
  });

  it('tên tự do: thêm bằng name, không có foodId, không gửi notes rỗng', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Me');
    await fireEvent.press(screen.getByRole('button', { name: 'Dùng tên tự do: Me' }));
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '30');
    await fireEvent.press(screen.getByRole('button', { name: 'Đơn vị *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'kg' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(shopping.addItem).toHaveBeenCalledWith('s1', 'l1', { name: 'Me', unitId: 'u-kg', quantity: '30.00' }));
    expect(shopping.addItem.mock.calls[0][2]).not.toHaveProperty('foodId');
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('chọn gợi ý: lưu foodId, đơn vị của gợi ý, không gửi name; đơn vị chỉ cùng nhóm đại lượng', async () => {
    catalogQ.useFoodSuggest.mockImplementation((_s: string, q: string) =>
      ({ data: q ? [{ id: 'f-ca', name: 'Cà chua', unitId: 'u-kg', type: 'food' }] : [] }));
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Cà');
    await fireEvent.press(screen.getByRole('button', { name: 'Cà chua' }));
    expect(screen.getByLabelText('Thực phẩm *').props.value).toBe('Cà chua');
    await fireEvent.press(screen.getByRole('button', { name: 'Đơn vị *' }));
    expect(screen.getByRole('button', { name: 'kg' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'g' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'bó' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'kg' }));
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '1');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(shopping.addItem).toHaveBeenCalledWith('s1', 'l1', { foodId: 'f-ca', unitId: 'u-kg', quantity: '1.00' }));
    expect(shopping.addItem.mock.calls[0][2]).not.toHaveProperty('name');
  });

  it('sửa chữ sau khi chọn gợi ý thì bỏ foodId', async () => {
    catalogQ.useFoodSuggest.mockImplementation((_s: string, q: string) =>
      ({ data: q ? [{ id: 'f-ca', name: 'Cà chua', unitId: 'u-kg', type: 'food' }] : [] }));
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Cà');
    await fireEvent.press(screen.getByRole('button', { name: 'Cà chua' }));
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Cà chua bi');
    await fireEvent.press(screen.getByRole('button', { name: 'Đơn vị *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'kg' }));
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '2');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(shopping.addItem).toHaveBeenCalled());
    expect(shopping.addItem.mock.calls[0][2]).toEqual({ name: 'Cà chua bi', unitId: 'u-kg', quantity: '2.00' });
  });

  it('gộp trùng (BR09): toast MSG11 khi mặt hàng trả về đã có trong danh sách', async () => {
    const existing = { id: 'i-old', name: 'Gạo', unitId: 'u-kg', quantity: 5, status: 'to_buy', version: 1 };
    await setup({ items: [existing] });
    (shopping.addItem as jest.Mock).mockResolvedValue({ ...existing, quantity: 6 });
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Gạo');
    await fireEvent.press(screen.getByRole('button', { name: 'Dùng tên tự do: Gạo' }));
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '1');
    await fireEvent.press(screen.getByRole('button', { name: 'Đơn vị *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'kg' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(useToastStore.getState().message).toBe('“Gạo” đã có trong danh sách, số lượng đã được cộng dồn thành 6 kg.'));
  });

  it('E09: mất kết nối giữ dữ liệu, hiện MSG33 và "Thử lại" gọi lại Lưu', async () => {
    (shopping.addItem as jest.Mock)
      .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'offline' }))
      .mockResolvedValueOnce({ id: 'i-new', name: 'Me', unitId: 'u-kg', quantity: 30, version: 1 });
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Me');
    await fireEvent.press(screen.getByRole('button', { name: 'Dùng tên tự do: Me' }));
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '30');
    await fireEvent.press(screen.getByRole('button', { name: 'Đơn vị *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'kg' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText(MSG33)).toBeTruthy();
    expect(screen.getByLabelText('Thực phẩm *').props.value).toBe('Me');
    expect(screen.getByLabelText('Số lượng *').props.value).toBe('30');
    expect(router.back).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(shopping.addItem).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
  });

  it('409: hiện hộp thoại "Dữ liệu đã thay đổi" với nút Tải lại', async () => {
    (shopping.addItem as jest.Mock).mockRejectedValueOnce(new ApiError({ kind: 'http', status: 409, message: 'conflict' }));
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Me');
    await fireEvent.press(screen.getByRole('button', { name: 'Dùng tên tự do: Me' }));
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '30');
    await fireEvent.press(screen.getByRole('button', { name: 'Đơn vị *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'kg' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Dữ liệu đã thay đổi')).toBeTruthy();
    expect(screen.getByText('Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tải lại' }));
    expect(screen.queryByText('Dữ liệu đã thay đổi')).toBeNull();
  });
});

describe('UC08 · sửa và xóa mặt hàng', () => {
  const item = { id: 'i1', listId: 'l1', foodId: 'f-ca', name: 'Cà chua', unitId: 'u-kg', quantity: 1, status: 'to_buy', notes: 'Chọn quả chín vừa', version: 3 };

  it('409 khi sửa: Tải lại nạp lại form theo dữ liệu mới của người kia', async () => {
    mockParams = { listId: 'l1', itemId: 'i1' };
    (shopping.patchItem as jest.Mock).mockRejectedValueOnce(new ApiError({ kind: 'http', status: 409, message: 'conflict' }));
    await setup({ items: [item] });
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '5');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await screen.findByText('Dữ liệu đã thay đổi');
    shoppingQ.useShoppingList.mockReturnValue({ data: { ...cached, items: [{ ...item, quantity: 3, version: 4 }] }, isLoading: false });
    await fireEvent.press(screen.getByRole('button', { name: 'Tải lại' }));
    await waitFor(() => expect(screen.getByLabelText('Số lượng *').props.value).toBe('3'));
  });

  it('chế độ sửa điền sẵn dữ liệu, đơn vị chỉ đọc, Lưu gọi patchItem đúng tham số', async () => {
    mockParams = { listId: 'l1', itemId: 'i1' };
    await setup({ items: [item] });
    expect(screen.getByText('Sửa mặt hàng')).toBeTruthy();
    expect(screen.getByLabelText('Thực phẩm *').props.value).toBe('Cà chua');
    expect(screen.getByLabelText('Số lượng *').props.value).toBe('1');
    expect(screen.getByText('kg')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Đơn vị *' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(shopping.patchItem).toHaveBeenCalledWith('s1', 'i1', 3, { quantity: '1.00', notes: 'Chọn quả chín vừa' }));
    expect(shopping.addItem).not.toHaveBeenCalled();
  });

  it('mặt hàng tên tự do (không foodId) vẫn gửi name khi sửa', async () => {
    mockParams = { listId: 'l1', itemId: 'i1' };
    await setup({ items: [{ ...item, foodId: null, name: 'Rau thơm các loại' }] });
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(shopping.patchItem).toHaveBeenCalledWith('s1', 'i1', 3, { name: 'Rau thơm các loại', quantity: '1.00', notes: 'Chọn quả chín vừa' }));
  });

  it('mặt hàng đã cất tủ: toast MSG32, quay lại và không mở form', async () => {
    mockParams = { listId: 'l1', itemId: 'i1' };
    await setup({ items: [{ ...item, status: 'stocked' }] });
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(useToastStore.getState().message).toBe('Mặt hàng đã được cất vào tủ lạnh nên không thể sửa hoặc hoàn tác.');
    expect(screen.queryByRole('button', { name: 'Lưu' })).toBeNull();
  });

  it('xóa mặt hàng qua hộp thoại xác nhận rồi gọi deleteItem', async () => {
    mockParams = { listId: 'l1', itemId: 'i1' };
    await setup({ items: [item] });
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa mặt hàng' }));
    expect(screen.getByText('Bạn có chắc chắn muốn xóa “Cà chua” khỏi danh sách?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(shopping.deleteItem).toHaveBeenCalledWith('s1', 'i1'));
  });
});
