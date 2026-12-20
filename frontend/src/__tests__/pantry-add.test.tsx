import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PantryAdd from '@/app/pantry-add';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: jest.fn(() => ({})) }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors') }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn(), useFoodSuggest: jest.fn(), useFoodDirectory: jest.fn() }));
jest.mock('@/features/fridge/stock', () => ({ ...jest.requireActual('@/features/fridge/stock'), createLot: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const routerMod = jest.requireMock('expo-router');
const stock = jest.requireMock('@/features/fridge/stock');
const home = jest.requireMock('@/features/home/queries');
const catalogQ = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = {
  categories: [{ id: 'c1', name: 'Rau củ' }, { id: 'c2', name: 'Thực phẩm khác' }],
  units: [{ id: 'u-hop', name: 'hộp', dimension: 'count', factorToBase: 1, isBase: true }],
  locations: [],
};
const milk = { id: 'f-milk', name: 'Sữa tươi không đường', type: 'food', categoryId: 'c2', unitId: 'u-hop', defaultLocation: 'door', shelfLives: { door: 7 } };

function setup() {
  return render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><PantryAdd /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', name: 'Nhóm Gia đình', kind: 'family' }, spaces: [] });
  catalogQ.useCatalog.mockReturnValue({ data: catalog });
  catalogQ.useFoodSuggest.mockReturnValue({ data: [milk] });
  catalogQ.useFoodDirectory.mockReturnValue({ data: { [milk.id]: milk } });
  routerMod.useLocalSearchParams.mockReturnValue({});
  stock.createLot.mockResolvedValue({ id: 'lot1' });
});

async function fillValid() {
  await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'sữa t');
  await fireEvent.press(screen.getByRole('button', { name: 'Sữa tươi không đường' }));
  await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '2');
}

describe('UC11 · B Thêm thực phẩm', () => {
  it('mở từ tìm kiếm (UC20) điền sẵn thực phẩm, đơn vị, vị trí và hạn đề xuất', async () => {
    routerMod.useLocalSearchParams.mockReturnValue({ foodId: 'f-milk' });
    await setup();
    await waitFor(() => expect(screen.getByLabelText('Thực phẩm *').props.value).toBe('Sữa tươi không đường'));
    expect(screen.getByLabelText('Ngày hết hạn *').props.value).toBe('15/12/2025');
    expect(screen.getByText('hộp')).toBeTruthy();
  });

  it('lưu vào kho từ phiếu nhập đã điền lượng thiếu', async () => {
    routerMod.useLocalSearchParams.mockReturnValue({ foodId: 'f-milk', unitId: 'u-hop', quantity: '2.00', sourceSpaceId: 's1' });
    await setup();
    await waitFor(() => expect(screen.getByLabelText('Số lượng *').props.value).toBe('2.00'));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(stock.createLot).toHaveBeenCalledWith(
      's1', expect.objectContaining({ foodId: 'f-milk', unitId: 'u-hop', quantity: '2.00' }),
      '2025-12-08', '2025-12-15', false,
    ));
  });

  it('giữ dấu tiếng Việt trong ô nhập và hiển thị thực phẩm khớp', async () => {
    await setup();
    const text = 'Sữa tươi';
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), text);
    expect(screen.getByLabelText('Thực phẩm *').props.value).toBe(text);
    expect(catalogQ.useFoodSuggest).toHaveBeenCalledWith('s1', text);
    expect(screen.getByRole('button', { name: 'Sữa tươi không đường' })).toBeTruthy();
  });

  it('B4: chọn gợi ý điền đơn vị, vị trí và hạn đề xuất', async () => {
    await setup();
    await fillValid();
    expect(screen.getByLabelText('Ngày hết hạn *').props.value).toBe('15/12/2025');
    expect(screen.getByText('Cánh tủ')).toBeTruthy();
    expect(screen.getByText('hộp')).toBeTruthy();
  });

  it('B7: lưu thành công hiện MSG10 và quay lại', async () => {
    await setup();
    await fillValid();
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(stock.createLot).toHaveBeenCalledWith('s1', expect.objectContaining({ foodId: 'f-milk' }), '2025-12-08', '2025-12-15', false);
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('E06: thiếu trường hiện MSG01, E07: MSG16, không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getAllByText('Vui lòng nhập đầy đủ các trường bắt buộc.').length).toBeGreaterThan(0);
    await fillValid();
    await fireEvent.changeText(screen.getByLabelText('Số lượng *'), '0,555');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Số lượng phải là số dương, tối đa hai chữ số thập phân.')).toBeTruthy();
    expect(stock.createLot).not.toHaveBeenCalled();
  });

  it('E08: hạn trước ngày mua hiện MSG14', async () => {
    await setup();
    await fillValid();
    await fireEvent.changeText(screen.getByLabelText('Ngày hết hạn *'), '01/12/2025');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Ngày hết hạn không được trước ngày mua.')).toBeTruthy();
    expect(stock.createLot).not.toHaveBeenCalled();
  });

  it('E09: hạn đã qua hỏi xác nhận; "Vẫn lưu" gửi confirmExpired', async () => {
    await setup();
    await fillValid();
    await fireEvent.changeText(screen.getByLabelText('Ngày mua *'), '05/12/2025');
    await fireEvent.changeText(screen.getByLabelText('Ngày hết hạn *'), '06/12/2025');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Lưu thực phẩm đã hết hạn?')).toBeTruthy();
    expect(stock.createLot).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Vẫn lưu' }));
    await waitFor(() => expect(stock.createLot).toHaveBeenCalled());
    expect(stock.createLot.mock.calls[0][4]).toBe(true);
  });

  it('E05: thêm thực phẩm mới qua màn riêng rồi quay về biểu mẫu', async () => {
    catalogQ.useFoodSuggest.mockReturnValue({ data: [] });
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Sữa tươi thanh trùng');
    await fireEvent.press(screen.getByRole('button', { name: /Thêm thực phẩm mới/ }));
    expect(screen.getByText('Thực phẩm mới')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Dùng thực phẩm này' }));
    expect(screen.getAllByText('Vui lòng nhập đầy đủ các trường bắt buộc.').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Loại thực phẩm *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Thực phẩm khác' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dùng thực phẩm này' }));
    expect(screen.getByText('Thêm thực phẩm')).toBeTruthy();
    expect((screen.getByLabelText('Thực phẩm *').props.value)).toBe('Sữa tươi thanh trùng');
  });

  it('E05: lỗi cũ của vị trí biến mất khi thực phẩm mới tự đặt vị trí', async () => {
    catalogQ.useFoodSuggest.mockReturnValue({ data: [] });
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getAllByText('Vui lòng nhập đầy đủ các trường bắt buộc.')).toHaveLength(5);
    await fireEvent.changeText(screen.getByLabelText('Thực phẩm *'), 'Thử K2-28');
    await fireEvent.press(screen.getByRole('button', { name: /Thêm thực phẩm mới/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Loại thực phẩm *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Thực phẩm khác' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dùng thực phẩm này' }));
    expect(screen.getAllByText('Vui lòng nhập đầy đủ các trường bắt buộc.')).toHaveLength(3);
  });

  it('mất kết nối giữ dữ liệu, hiện MSG33 và Thử lại', async () => {
    stock.createLot.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup();
    await fillValid();
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy());
    expect(screen.getByLabelText('Số lượng *').props.value).toBe('2');
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
  });
});
