import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ShoppingListScreen from '@/app/shopping-list';
import { ApiError } from '@/api/errors';
import * as shopping from '@/features/shopping/shopping';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ id: 'l1' }), useNavigation: () => ({ dispatch: () => undefined }), usePreventRemove: () => undefined }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors'), useSessionStore: (sel: any) => sel({ session: { userId: 'u-hieu' } }) }));
jest.mock('@/features/shopping/queries', () => ({ useShoppingList: jest.fn() }));
jest.mock('@/features/shopping/shopping', () => ({
  ...jest.requireActual('@/features/shopping/shopping'),
  purchaseItem: jest.fn(), undoPurchase: jest.fn(), savePurchaseDetails: jest.fn(),
}));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn(), useProfile: jest.fn(() => ({ data: undefined })) }));
jest.mock('@/features/groups/queries', () => ({ useSpaceDetail: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const shoppingQueries = jest.requireMock('@/features/shopping/queries');
const catalogQueries = jest.requireMock('@/features/catalog/queries');
const home = jest.requireMock('@/features/home/queries');
const groupQueries = jest.requireMock('@/features/groups/queries');

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = { units: [{ id: 'u-bo', name: 'bó', dimension: 'count' }, { id: 'u-kg', name: 'kg', dimension: 'mass' }] };
const list = { id: 'l1', name: 'Chợ đầu tuần', plannedDate: '2025-12-08', status: 'shopping', notes: '', version: 3, totalCost: 0 };
const members = [
  { userId: 'u-hieu', role: 'leader', fullName: 'Hiếu', avatarObjectId: null },
  { userId: 'u-duc', role: 'member', fullName: 'Đức', avatarObjectId: null },
];

function item(over: Record<string, unknown>) {
  return { id: 'i-x', listId: 'l1', foodId: null, name: 'Mặt hàng', unitId: 'u-kg', dimension: 'mass', quantity: 1, actualQuantity: null, unitPrice: null, status: 'to_buy', assigneeId: null, purchasedBy: null, purchasedAt: null, lotId: null, notes: '', version: 1, ...over };
}

const cc = item({ id: 'i-cc', name: 'Cà chua', quantity: 1 });
const hl = item({ id: 'i-hl', name: 'Hành lá', unitId: 'u-bo', quantity: 1, dimension: 'count', status: 'assigned', assigneeId: 'u-duc' });
const tbc = item({ id: 'i-tbc', name: 'Thịt ba chỉ', quantity: 0.8, status: 'purchased', purchasedBy: 'u-hieu', purchasedAt: '2025-12-08T10:25:00Z', unitPrice: 60000, version: 2 });
const tr = item({ id: 'i-tr', name: 'Trứng gà', unitId: 'u-bo', quantity: 10, dimension: 'count', status: 'stocked' });

function bought(source: Record<string, unknown>, over: Record<string, unknown> = {}) {
  return item({ ...source, status: 'purchased', purchasedBy: 'u-hieu', purchasedAt: '2025-12-08T10:25:00Z', version: 2, ...over });
}

async function setup(opts: { list?: any; items?: any[] } = {}) {
  home.useActiveSpace.mockReturnValue({
    spaceId: 's1',
    space: { id: 's1', kind: 'family', name: 'Nhóm Gia đình', role: 'leader' },
    spaces: [],
  });
  catalogQueries.useCatalog.mockReturnValue({ data: catalog });
  groupQueries.useSpaceDetail.mockReturnValue({ data: { members, recentActivity: [] }, isLoading: false, isError: false });
  shoppingQueries.useShoppingList.mockReturnValue({
    data: { list: opts.list ?? list, items: opts.items ?? [cc, hl, tbc, tr] },
    isLoading: false, isError: false, refetch: jest.fn(),
  });
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><ShoppingListScreen /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null, action: null });
});

describe('UC09 · đánh dấu mua', () => {
  it('chạm vòng tròn mặt hàng Cần mua gọi purchaseItem rồi mở sheet nhập thêm', async () => {
    (shopping.purchaseItem as jest.Mock).mockResolvedValue({ outcome: 'purchased', current: bought(cc, { quantity: 1, unitId: 'u-kg' }) });
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Cà chua' }));
    await waitFor(() => expect(shopping.purchaseItem).toHaveBeenCalledWith('s1', 'i-cc', {}));
    expect(await screen.findByText('Đã đánh dấu mua · nhập thêm nếu cần')).toBeTruthy();
    expect(screen.getByLabelText('Số lượng thực tế')).toHaveProp('value', '1');
  });

  it('Xong với số lượng và đơn giá gọi savePurchaseDetails đúng tham số, toast MSG10', async () => {
    const current = bought(cc);
    (shopping.purchaseItem as jest.Mock).mockResolvedValue({ outcome: 'purchased', current });
    (shopping.savePurchaseDetails as jest.Mock).mockResolvedValue(null);
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Cà chua' }));
    await screen.findByLabelText('Số lượng thực tế');
    await fireEvent.changeText(screen.getByLabelText('Số lượng thực tế'), '0,8');
    await fireEvent.changeText(screen.getByLabelText('Đơn giá'), '25.000');
    await fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
    await waitFor(() => expect(shopping.savePurchaseDetails).toHaveBeenCalledWith('s1', current, { actualQuantity: '0.80', unitPrice: 25000 }));
    await waitFor(() => expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.'));
    await waitFor(() => expect(screen.queryByLabelText('Số lượng thực tế')).toBeNull());
  });

  it('số lượng sai hiện lỗi MSG16 và không gọi API', async () => {
    (shopping.purchaseItem as jest.Mock).mockResolvedValue({ outcome: 'purchased', current: bought(cc) });
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Cà chua' }));
    await screen.findByLabelText('Số lượng thực tế');
    await fireEvent.changeText(screen.getByLabelText('Số lượng thực tế'), '0');
    await fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
    expect(screen.getByText('Số lượng phải là số dương, tối đa hai chữ số thập phân.')).toBeTruthy();
    expect(shopping.savePurchaseDetails).not.toHaveBeenCalled();
  });

  it('đơn giá sai hiện lỗi và không gọi API', async () => {
    (shopping.purchaseItem as jest.Mock).mockResolvedValue({ outcome: 'purchased', current: bought(cc) });
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Cà chua' }));
    await screen.findByLabelText('Đơn giá');
    await fireEvent.changeText(screen.getByLabelText('Đơn giá'), 'abc');
    await fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
    expect(screen.getByText('Đơn giá không hợp lệ: nhập số không âm.')).toBeTruthy();
    expect(shopping.savePurchaseDetails).not.toHaveBeenCalled();
  });

  it('mặt hàng giao cho Đức hỏi mua thay bằng đúng chữ MSG12; Hủy không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Hành lá' }));
    expect(await screen.findByText('Mua thay?')).toBeTruthy();
    expect(screen.getByText('Mặt hàng này đang được giao cho Đức. Bạn có muốn đánh dấu mua thay không?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Hủy' }));
    expect(shopping.purchaseItem).not.toHaveBeenCalled();
  });

  it('Mua thay gọi purchaseItem với onBehalf', async () => {
    (shopping.purchaseItem as jest.Mock).mockResolvedValue({ outcome: 'purchased', current: bought(hl, { unitId: 'u-bo' }) });
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Hành lá' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Mua thay' }));
    await waitFor(() => expect(shopping.purchaseItem).toHaveBeenCalledWith('s1', 'i-hl', { onBehalf: true }));
  });

  it('người khác đã mua trước: hộp thoại "Dữ liệu đã thay đổi" với nút Xem lại danh sách, không mở sheet', async () => {
    (shopping.purchaseItem as jest.Mock).mockResolvedValue({ outcome: 'already_purchased', current: bought(cc, { purchasedBy: 'u-duc' }) });
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Cà chua' }));
    expect(await screen.findByText('Dữ liệu đã thay đổi')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xem lại danh sách' })).toBeTruthy();
    expect(screen.queryByLabelText('Số lượng thực tế')).toBeNull();
  });

  it('chạm mặt hàng đã mua gọi undoPurchase và toast MSG10', async () => {
    (shopping.undoPurchase as jest.Mock).mockResolvedValue(undefined);
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Thịt ba chỉ' }));
    await waitFor(() => expect(shopping.undoPurchase).toHaveBeenCalledWith('s1', 'i-tbc'));
    await waitFor(() => expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.'));
  });

  it('mặt hàng đã cất tủ: toast MSG32, không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Trứng gà' }));
    expect(useToastStore.getState().message).toBe('Mặt hàng đã được cất vào tủ lạnh nên không thể sửa hoặc hoàn tác.');
    expect(shopping.purchaseItem).not.toHaveBeenCalled();
    expect(shopping.undoPurchase).not.toHaveBeenCalled();
  });

  it('mất kết nối: toast MSG33 có nút Thử lại, bấm lại gọi purchaseItem', async () => {
    (shopping.purchaseItem as jest.Mock)
      .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'offline' }))
      .mockResolvedValueOnce({ outcome: 'purchased', current: bought(cc) });
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Cà chua' }));
    await waitFor(() => expect(useToastStore.getState().action?.label).toBe('Thử lại'));
    expect(useToastStore.getState().message).toBe('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
    await act(async () => {
      useToastStore.getState().action?.onPress();
    });
    await waitFor(() => expect(shopping.purchaseItem).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Đã đánh dấu mua · nhập thêm nếu cần')).toBeTruthy();
  });

  it('đang xử lý một mặt hàng thì chạm tiếp không gọi lại API', async () => {
    (shopping.purchaseItem as jest.Mock).mockReturnValue(new Promise(() => undefined));
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Cà chua' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đánh dấu Cà chua' }));
    expect(shopping.purchaseItem).toHaveBeenCalledTimes(1);
  });

  it('danh sách đã hoàn tất: vòng tròn không bấm được', async () => {
    await setup({ list: { ...list, status: 'completed' } });
    expect(screen.queryByRole('checkbox', { name: 'Đánh dấu Cà chua' })).toBeNull();
  });

  it('chế độ chọn nhiều: vòng tròn không bấm được (chỉ là ô chọn)', async () => {
    await setup();
    await fireEvent(screen.getByRole('button', { name: 'Cà chua' }), 'longPress');
    expect(screen.queryByRole('checkbox', { name: 'Đánh dấu Cà chua' })).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Cà chua' })).toBeTruthy();
  });

  it('dòng đã mua hiện người mua, giờ và thành tiền', async () => {
    await setup();
    expect(screen.getByText(/^Đã mua bởi Hiếu · .* · 48.000 ₫$/)).toBeTruthy();
  });
});
