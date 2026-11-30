import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LotActions, type LotRequest } from '@/features/fridge/LotActions';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors') }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/fridge/adjust', () => ({ ...jest.requireActual('@/features/fridge/adjust'), consumeLot: jest.fn(), discardLot: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const adjust = jest.requireMock('@/features/fridge/adjust');
const home = jest.requireMock('@/features/home/queries');
const catalogQ = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = { categories: [], locations: [], units: [{ id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false }, { id: 'u-bia', name: 'bìa', dimension: 'count', factorToBase: 1, isBase: false }] };
const lot = (o: any) => ({ id: 'l', foodId: 'f', name: 'Cà chua', unitId: 'u-kg', dimension: 'mass', initialQuantity: 1, remainingQuantity: 1, storageLocation: 'crisper', purchasedOn: '2025-12-05', expiresOn: '2025-12-09', expiryState: 'expiring', lifecycle: 'active', notes: '', version: 1, ...o });
const a = lot({ id: 'a', remainingQuantity: 0.4 });
const b = lot({ id: 'b', remainingQuantity: 0.6, expiresOn: '2025-12-14', expiryState: 'fresh' });
const tofu = lot({ id: 't', name: 'Đậu phụ', unitId: 'u-bia', initialQuantity: 2, remainingQuantity: 2, expiresOn: '2025-12-07', expiryState: 'expired', storageLocation: 'chill' });

async function setup(request: LotRequest | null, lots: any[], name = 'Cà chua') {
  const onClose = jest.fn();
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><LotActions request={request} lots={lots} foodName={name} onClose={onClose} /></QueryClientProvider></SafeAreaProvider>);
  return { onClose };
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  catalogQ.useCatalog.mockReturnValue({ data: catalog });
  adjust.consumeLot.mockResolvedValue({ data: { foodId: 'f' } });
  adjust.discardLot.mockResolvedValue({ remainingQuantity: 0, estimatedWasteCost: 16000 });
});

describe('UC13 · B Đã dùng', () => {
  it('B2–B3: nhập 0,5 hiện xem trước FEFO và gửi lô sớm nhất với chiến lược fefo', async () => {
    const { onClose } = await setup({ kind: 'food-use' }, [b, a]);
    await fireEvent.changeText(screen.getByLabelText('Lượng sử dụng'), '0,5');
    expect(screen.getByText('• Lô HSD 09/12: 0,4 kg – hết lô, chuyển Đã dùng hết')).toBeTruthy();
    expect(screen.getByText('• Lô HSD 14/12: 0,1 kg – còn 0,5 kg')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(adjust.consumeLot).toHaveBeenCalledWith('s1', 'a', '0.50', 'u-kg', 'fefo'));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    expect(onClose).toHaveBeenCalled();
  });

  it('nút nhanh "Hết" điền tổng còn; "Một nửa" điền một nửa', async () => {
    await setup({ kind: 'food-use' }, [a, b]);
    await fireEvent.press(screen.getByRole('button', { name: 'Một nửa' }));
    expect(screen.getByLabelText('Lượng sử dụng').props.value).toBe('0,5');
    await fireEvent.press(screen.getByRole('button', { name: 'Hết' }));
    expect(screen.getByLabelText('Lượng sử dụng').props.value).toBe('1');
  });

  it('E02: vượt lượng còn lại hiện MSG17 và không gọi API', async () => {
    await setup({ kind: 'food-use' }, [a, b]);
    await fireEvent.changeText(screen.getByLabelText('Lượng sử dụng'), '2');
    expect(screen.getByText('Lượng nhập vượt quá lượng còn lại (1 kg).')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(adjust.consumeLot).not.toHaveBeenCalled();
  });

  it('B3a: "Chọn lô cụ thể…" chuyển sang dùng đích danh một lô, rồi "Dùng theo FEFO" quay lại', async () => {
    await setup({ kind: 'food-use' }, [a, b]);
    await fireEvent.press(screen.getByRole('button', { name: 'Chọn lô cụ thể…' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lô HSD 09/12/2025 · 0,4 kg' }));
    expect(screen.getByText('Dùng lô HSD 09/12/2025')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Lượng sử dụng'), '0,2');
    expect(screen.getByText('• Lô HSD 09/12: 0,2 kg – còn 0,2 kg')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(adjust.consumeLot).toHaveBeenCalledWith('s1', 'a', '0.20', 'u-kg', 'lot'));
  });

  it('E03: chỉ còn lô quá hạn hỏi; "Vẫn dùng lô này" dùng đích danh lô đó', async () => {
    await setup({ kind: 'food-use' }, [tofu], 'Đậu phụ');
    expect(screen.getByText('Chỉ còn lô đã hết hạn')).toBeTruthy();
    expect(screen.getByText('Đậu phụ chỉ còn lô đã hết hạn (HSD 07/12/2025). Bạn vẫn muốn dùng lô quá hạn, hay chuyển sang Bỏ đi?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Vẫn dùng lô này' }));
    await fireEvent.changeText(screen.getByLabelText('Lượng sử dụng'), '1');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(adjust.consumeLot).toHaveBeenCalledWith('s1', 't', '1.00', 'u-bia', 'lot'));
  });

  it('mất kết nối giữ sheet và hiện MSG33', async () => {
    adjust.consumeLot.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup({ kind: 'food-use' }, [a, b]);
    await fireEvent.changeText(screen.getByLabelText('Lượng sử dụng'), '0,5');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
  });
});

describe('UC13 · C Bỏ đi và menu lô', () => {
  it('menu lô: Sửa lô mở màn sửa', async () => {
    await setup({ kind: 'menu', lot: a }, [a, b]);
    await fireEvent.press(screen.getByRole('button', { name: 'Sửa lô' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/lot-edit', params: { lotId: 'a' } });
  });

  it('C2–C4: lô quá hạn mặc định lý do Hết hạn, lượng mặc định toàn bộ, toast kèm giá trị lãng phí', async () => {
    const { onClose } = await setup({ kind: 'menu', lot: tofu }, [tofu], 'Đậu phụ');
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ đi' }));
    expect(screen.getByLabelText('Lượng bỏ đi').props.value).toBe('2');
    expect(screen.getByRole('button', { name: 'Hết hạn' }).props.accessibilityState.selected).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận bỏ đi' }));
    await waitFor(() => expect(adjust.discardLot).toHaveBeenCalledWith('s1', 't', '2.00', 'Hết hạn'));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi. Giá trị lãng phí ước tính 16.000 ₫.');
    expect(onClose).toHaveBeenCalled();
  });

  it('C3a: lượng bỏ vượt còn lại hiện MSG17', async () => {
    await setup({ kind: 'menu', lot: tofu }, [tofu], 'Đậu phụ');
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ đi' }));
    await fireEvent.changeText(screen.getByLabelText('Lượng bỏ đi'), '3');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận bỏ đi' }));
    expect(screen.getByText('Lượng nhập vượt quá lượng còn lại (2 bìa).')).toBeTruthy();
    expect(adjust.discardLot).not.toHaveBeenCalled();
  });

  it('409 hiện hộp thoại "Dữ liệu đã thay đổi"', async () => {
    adjust.discardLot.mockRejectedValueOnce(new ApiError({ kind: 'http', status: 409, message: 'x' }));
    await setup({ kind: 'menu', lot: tofu }, [tofu], 'Đậu phụ');
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ đi' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận bỏ đi' }));
    await screen.findByText('Dữ liệu đã thay đổi');
  });
});
