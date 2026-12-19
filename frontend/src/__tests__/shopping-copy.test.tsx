import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Keyboard } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ShoppingCopy from '@/app/shopping-copy';
import { ApiError } from '@/api/errors';
import * as shopping from '@/features/shopping/shopping';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ sourceId: 'l-old' }) }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors') }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/shopping/queries', () => ({ useShoppingList: jest.fn() }));
jest.mock('@/features/shopping/shopping', () => ({ ...jest.requireActual('@/features/shopping/shopping'), copyListWithEdits: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const home = jest.requireMock('@/features/home/queries');
const catalogQ = jest.requireMock('@/features/catalog/queries');
const shoppingQ = jest.requireMock('@/features/shopping/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const units = [
  { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true },
  { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
  { id: 'u-bo', name: 'bó', dimension: 'count', factorToBase: 1, isBase: true },
];
const list = { id: 'l-old', name: 'Đi chợ cuối tuần', plannedDate: '2025-12-06', status: 'completed', notes: '', version: 4, totalCost: 85000 };
const items = [
  { id: 'a', listId: 'l-old', foodId: 'f-rm', name: 'Rau muống', unitId: 'u-bo', quantity: 2, status: 'purchased', version: 1 },
  { id: 'b', listId: 'l-old', foodId: 'f-ca', name: 'Cà chua', unitId: 'u-kg', quantity: 1, status: 'purchased', version: 1 },
  { id: 'c', listId: 'l-old', foodId: 'f-tb', name: 'Thịt ba chỉ', unitId: 'u-kg', quantity: 0.5, status: 'purchased', version: 1 },
];
const MSG33 = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

function setup(data: any = { list, items }) {
  shoppingQ.useShoppingList.mockReturnValue({ data, isLoading: false });
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><ShoppingCopy /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', name: 'Nhóm Gia đình', role: 'leader' }, spaces: [] });
  catalogQ.useCatalog.mockReturnValue({ data: { categories: [], units, locations: [] } });
  (shopping.copyListWithEdits as jest.Mock).mockResolvedValue({ id: 'l-new' });
});

describe('UC08 · A1 Tạo từ danh sách cũ', () => {
  it('hiện nguồn, tên mặc định và tất cả mặt hàng đã chọn', async () => {
    await setup();
    expect(screen.getByText('Tạo từ danh sách cũ')).toBeTruthy();
    expect(screen.getByText('Nguồn: Đi chợ cuối tuần · 06/12/2025')).toBeTruthy();
    expect(screen.getByLabelText('Tên danh sách').props.value).toBe('Đi chợ cuối tuần');
    expect(screen.getByText('Mặt hàng (3/3 đã chọn)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tạo (3 mặt hàng)' })).toBeTruthy();
  });

  it('bỏ chọn một mặt hàng làm k giảm và truyền đúng edits', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Cà chua' }));
    expect(screen.getByText('Mặt hàng (2/3 đã chọn)')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo (2 mặt hàng)' }));
    await waitFor(() => expect(shopping.copyListWithEdits).toHaveBeenCalled());
    const [spaceId, sourceId, input, sent, edits] = (shopping.copyListWithEdits as jest.Mock).mock.calls[0];
    expect([spaceId, sourceId]).toEqual(['s1', 'l-old']);
    expect(input).toEqual({ name: 'Đi chợ cuối tuần', plannedDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
    expect(sent).toHaveLength(3);
    expect(edits).toEqual({
      a: { keep: true, quantity: '2' },
      b: { keep: false, quantity: '1' },
      c: { keep: true, quantity: '0,5' },
    });
  });

  it('số lượng sai hiện MSG16 dưới đúng dòng và không gọi API', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Số lượng Thịt ba chỉ'), '0,555');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo (3 mặt hàng)' }));
    expect(screen.getByText('Số lượng phải là số dương, tối đa hai chữ số thập phân.')).toBeTruthy();
    expect(shopping.copyListWithEdits).not.toHaveBeenCalled();
  });

  it('Bỏ chọn tất cả rồi Chọn tất cả; nút Tạo tắt khi không còn mặt hàng nào', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ chọn tất cả' }));
    expect(screen.getByRole('button', { name: 'Tạo (0 mặt hàng)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tạo (0 mặt hàng)' }).props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Chọn tất cả' }));
    expect(screen.getByText('Mặt hàng (3/3 đã chọn)')).toBeTruthy();
  });

  it('tạo thành công: toast MSG10 rồi chuyển sang danh sách mới', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo (3 mặt hàng)' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/shopping-list', params: { id: 'l-new' } }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('mất kết nối giữ dữ liệu, hiện MSG33 và Thử lại', async () => {
    (shopping.copyListWithEdits as jest.Mock)
      .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'offline' }))
      .mockResolvedValueOnce({ id: 'l-new' });
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách'), 'Chợ tuần sau');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo (3 mặt hàng)' }));
    expect(await screen.findByText(MSG33)).toBeTruthy();
    expect(screen.getByLabelText('Tên danh sách').props.value).toBe('Chợ tuần sau');
    expect(router.replace).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
  });

  it('sửa tên sau khi lỗi thì banner lỗi cũ mất đi', async () => {
    (shopping.copyListWithEdits as jest.Mock).mockRejectedValue(new ApiError({ kind: 'network', message: 'offline' }));
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách'), 'Chợ tuần sau');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo (3 mặt hàng)' }));
    expect(await screen.findByText(MSG33)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách'), 'Chợ tuần sau 2');
    expect(screen.queryByText(MSG33)).toBeNull();
  });

  it('bàn phím mở thì vùng cuộn chừa chỗ cuối và nút Tạo vẫn nằm trong màn', async () => {
    type Handler = (e: { endCoordinates: { height: number; screenY: number } }) => void;
    const handlers: Record<string, Handler[]> = {};
    jest.useFakeTimers();
    const spy = jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, cb: Handler) => {
      (handlers[name] ??= []).push(cb);
      return { remove: jest.fn() };
    }) as never);
    const paddingBottom = () => {
      const style = screen.getByTestId('copy-scroller').props.contentContainerStyle;
      return [style].flat(3).reduce((acc: number | undefined, s) => {
        if (!s || typeof s !== 'object') return acc;
        if ('paddingBottom' in s) return s.paddingBottom as number;
        if ('padding' in s) return s.padding as number;
        return acc;
      }, undefined);
    };
    try {
      await setup();
      expect(paddingBottom()).toBe(16);
      await act(async () => handlers.keyboardDidShow.forEach((cb) => cb({ endCoordinates: { height: 300, screenY: 500 } })));
      expect(paddingBottom()).toBe(324);
      expect(screen.getByRole('button', { name: 'Tạo (3 mặt hàng)' })).toBeTruthy();
    } finally {
      spy.mockRestore();
      jest.useRealTimers();
    }
  });
});
