import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import LotEdit from '@/app/lot-edit';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() }, useLocalSearchParams: () => ({ lotId: 'l1' }) }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors'), api: { get: jest.fn() } }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/fridge/adjust', () => ({ ...jest.requireActual('@/features/fridge/adjust'), fetchLot: jest.fn(), patchLot: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const { api } = jest.requireMock('@/api');
const adjust = jest.requireMock('@/features/fridge/adjust');
const home = jest.requireMock('@/features/home/queries');
const catalogQ = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = { categories: [], locations: [], units: [{ id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false }] };
const detail = { id: 'l1', foodId: 'f1', name: 'Thịt ba chỉ', unitId: 'u-kg', dimension: 'mass', initialQuantity: 0.5, remainingQuantity: 0.5, storageLocation: 'chill', purchasedOn: '2025-12-08', expiresOn: '2025-12-11', expiryState: 'expiring', lifecycle: 'active', notes: '', version: 4, movements: [] };

function setup() {
  return render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><LotEdit /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  catalogQ.useCatalog.mockReturnValue({ data: catalog });
  adjust.fetchLot.mockResolvedValue(detail);
  adjust.patchLot.mockResolvedValue({});
  (api.get as jest.Mock).mockResolvedValue({ data: { items: [{ id: 'f1', type: 'food', shelfLives: { freezer: 120, chill: 3 } }] } });
});

describe('UC13 · A Sửa lô', () => {
  it('A1: điền sẵn dữ liệu, đơn vị và ngày mua chỉ đọc', async () => {
    await setup();
    await screen.findByText('Sửa lô · Thịt ba chỉ');
    expect(screen.getByLabelText('Số lượng còn lại *').props.value).toBe('0,5');
    expect(screen.getByLabelText('Ngày hết hạn *').props.value).toBe('11/12/2025');
    expect(screen.getByLabelText('Ngày mua').props.editable).toBe(false);
  });

  it('lưu chỉ gửi trường đã đổi kèm version (If-Match) rồi hiện MSG10', async () => {
    await setup();
    await screen.findByText('Sửa lô · Thịt ba chỉ');
    await fireEvent.changeText(screen.getByLabelText('Số lượng còn lại *'), '0,3');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(adjust.patchLot).toHaveBeenCalledWith('s1', 'l1', 4, { remainingQuantity: '0.30' }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    expect(router.back).toHaveBeenCalled();
  });

  it('4a: MSG16 và MSG14 dưới ô, không gọi API', async () => {
    await setup();
    await screen.findByText('Sửa lô · Thịt ba chỉ');
    await fireEvent.changeText(screen.getByLabelText('Số lượng còn lại *'), '0,555');
    await fireEvent.changeText(screen.getByLabelText('Ngày hết hạn *'), '01/12/2025');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Số lượng phải là số dương, tối đa hai chữ số thập phân.')).toBeTruthy();
    expect(screen.getByText('Ngày hết hạn không được trước ngày mua.')).toBeTruthy();
    expect(adjust.patchLot).not.toHaveBeenCalled();
  });

  it('E01 (3a): đổi sang Ngăn đông hỏi cập nhật hạn; "Cập nhật hạn" điền hạn mới', async () => {
    await setup();
    await screen.findByText('Sửa lô · Thịt ba chỉ');
    await fireEvent.press(screen.getByRole('button', { name: 'Vị trí lưu trữ *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ngăn đông' }));
    await screen.findByText('Cập nhật ngày hết hạn?');
    expect(screen.getByText('Thịt ba chỉ ở Ngăn đông dùng được 120 ngày. Đổi ngày hết hạn thành 07/04/2026 (tính từ hôm nay)?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cập nhật hạn' }));
    expect(screen.getByLabelText('Ngày hết hạn *').props.value).toBe('07/04/2026');
  });

  it('E01: "Giữ hạn cũ" không đổi hạn', async () => {
    await setup();
    await screen.findByText('Sửa lô · Thịt ba chỉ');
    await fireEvent.press(screen.getByRole('button', { name: 'Vị trí lưu trữ *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ngăn đông' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Giữ hạn cũ' }));
    expect(screen.getByLabelText('Ngày hết hạn *').props.value).toBe('11/12/2025');
  });

  it('409 hiện hộp thoại và mất kết nối hiện MSG33', async () => {
    adjust.patchLot.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup();
    await screen.findByText('Sửa lô · Thịt ba chỉ');
    await fireEvent.changeText(screen.getByLabelText('Số lượng còn lại *'), '0,3');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
    adjust.patchLot.mockRejectedValueOnce(new ApiError({ kind: 'http', status: 409, message: 'x' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await screen.findByText('Dữ liệu đã thay đổi');
  });
});
