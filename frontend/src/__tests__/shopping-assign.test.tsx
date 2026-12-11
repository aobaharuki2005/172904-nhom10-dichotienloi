import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ShoppingListScreen from '@/app/shopping-list';
import { ApiError } from '@/api/errors';
import * as shopping from '@/features/shopping/shopping';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ id: 'l1' }), useNavigation: () => ({ dispatch: () => undefined }), usePreventRemove: () => undefined }));
jest.mock('@/features/shopping/queries', () => ({ useShoppingList: jest.fn() }));
jest.mock('@/features/shopping/shopping', () => ({ ...jest.requireActual('@/features/shopping/shopping'), assignItems: jest.fn() }));
jest.mock('@/features/groups/queries', () => ({ useSpaceDetail: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn(), useProfile: jest.fn(() => ({ data: undefined })) }));

const { router } = jest.requireMock('expo-router');
const shoppingQueries = jest.requireMock('@/features/shopping/queries');
const catalogQueries = jest.requireMock('@/features/catalog/queries');
const home = jest.requireMock('@/features/home/queries');
const groupQueries = jest.requireMock('@/features/groups/queries');

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = { units: [{ id: 'u-bo', name: 'bó', dimension: 'count' }, { id: 'u-kg', name: 'kg', dimension: 'mass' }] };
const list = { id: 'l1', name: 'Chợ đầu tuần', plannedDate: '2025-12-08', status: 'shopping', notes: '', version: 3, totalCost: 10000 };
const members = [
  { userId: 'u-hieu', role: 'leader', fullName: 'Hiếu', avatarObjectId: null },
  { userId: 'u-duc', role: 'member', fullName: 'Đức', avatarObjectId: null },
];

function item(over: Record<string, unknown>) {
  return { id: 'i-x', listId: 'l1', foodId: null, name: 'Mặt hàng', unitId: 'u-kg', dimension: 'mass', quantity: 1, actualQuantity: null, unitPrice: null, status: 'to_buy', assigneeId: null, purchasedBy: null, purchasedAt: null, lotId: null, notes: '', version: 1, ...over };
}

const items = [
  item({ id: 'i-rm', name: 'Rau muống', unitId: 'u-bo', quantity: 2, dimension: 'count' }),
  item({ id: 'i-cc', name: 'Cà chua', quantity: 1 }),
  item({ id: 'i-tbc', name: 'Thịt ba chỉ', quantity: 0.8, status: 'purchased', unitPrice: 60000 }),
  item({ id: 'i-hl', name: 'Hành lá', unitId: 'u-bo', quantity: 1, dimension: 'count', status: 'assigned', assigneeId: 'u-duc' }),
];

async function setup(opts: { spaceKind?: 'personal' | 'family'; role?: 'leader' | 'member' } = {}) {
  home.useActiveSpace.mockReturnValue({
    spaceId: 's1',
    space: { id: 's1', kind: opts.spaceKind ?? 'family', name: 'Nhóm Gia đình', role: opts.role ?? 'leader' },
    spaces: [],
  });
  catalogQueries.useCatalog.mockReturnValue({ data: catalog });
  groupQueries.useSpaceDetail.mockReturnValue({ data: { members, recentActivity: [] }, isLoading: false, isError: false });
  shoppingQueries.useShoppingList.mockReturnValue({ data: { list, items }, isLoading: false, isError: false, refetch: jest.fn() });
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><ShoppingListScreen /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

async function selectTwo() {
  await fireEvent(screen.getByRole('button', { name: 'Rau muống' }), 'longPress');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Cà chua' }));
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
});

describe('UC08-B Vào chế độ chọn', () => {
  it('trưởng nhóm nhấn giữ một mặt hàng để vào chế độ chọn với mặt hàng đó được chọn', async () => {
    await setup();
    await fireEvent(screen.getByRole('button', { name: 'Rau muống' }), 'longPress');
    expect(screen.getByText('Đã chọn 1')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Rau muống' })).toHaveProp('accessibilityState', { checked: true });
    expect(screen.getByRole('button', { name: 'Phân công (1)' })).toBeTruthy();
  });

  it('thành viên thường không vào được chế độ chọn', async () => {
    await setup({ role: 'member' });
    await fireEvent(screen.getByRole('button', { name: 'Rau muống' }), 'longPress');
    expect(screen.queryByText('Đã chọn 1')).toBeNull();
    expect(screen.getByRole('button', { name: 'Rau muống' })).toBeTruthy();
  });

  it('không gian cá nhân không vào được chế độ chọn', async () => {
    await setup({ spaceKind: 'personal' });
    await fireEvent(screen.getByRole('button', { name: 'Rau muống' }), 'longPress');
    expect(screen.queryByText('Đã chọn 1')).toBeNull();
  });

  it('nút ✕ thoát chế độ chọn', async () => {
    await setup();
    await fireEvent(screen.getByRole('button', { name: 'Rau muống' }), 'longPress');
    await fireEvent.press(screen.getByRole('button', { name: 'Hủy chọn' }));
    expect(screen.queryByText('Đã chọn 1')).toBeNull();
    expect(screen.getByRole('button', { name: 'Rau muống' })).toBeTruthy();
  });
});

describe('UC08-B Chọn nhiều', () => {
  it('tiêu đề "Đã chọn 2" và nút "Phân công (2)"', async () => {
    await setup();
    await selectTwo();
    expect(screen.getByText('Đã chọn 2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Phân công (2)' })).toBeTruthy();
  });

  it('nhấn dòng đã chọn sẽ bỏ chọn', async () => {
    await setup();
    await selectTwo();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Cà chua' }));
    expect(screen.getByText('Đã chọn 1')).toBeTruthy();
  });

  it('mặt hàng đã giao hiện "Đã giao cho Đức" trong chế độ chọn', async () => {
    await setup();
    await fireEvent(screen.getByRole('button', { name: 'Hành lá' }), 'longPress');
    expect(screen.getByText('Đã giao cho Đức')).toBeTruthy();
  });
});

describe('UC08-B Giao việc', () => {
  it('mở sheet thấy thành viên và số mặt hàng đang giao', async () => {
    await setup();
    await selectTwo();
    await fireEvent.press(screen.getByRole('button', { name: 'Phân công (2)' }));
    expect(screen.getByText('Giao 2 mặt hàng cho')).toBeTruthy();
    expect(screen.getByText('Hiếu (Trưởng nhóm)')).toBeTruthy();
    expect(screen.getByText('Đang được giao 1 mặt hàng')).toBeTruthy();
    expect(screen.queryByText('Bỏ phân công')).toBeNull();
  });

  it('chọn Đức và Giao việc gọi assignItems rồi toast MSG10', async () => {
    (shopping.assignItems as jest.Mock).mockResolvedValue({ done: 2, skipped: 0 });
    await setup();
    await selectTwo();
    await fireEvent.press(screen.getByRole('button', { name: 'Phân công (2)' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Đức' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Giao việc' }));
    await waitFor(() => expect(shopping.assignItems).toHaveBeenCalledWith('s1', [items[0], items[1]], 'u-duc'));
    await waitFor(() => expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.'));
    expect(screen.queryByText('Đã chọn 2')).toBeNull();
  });

  it('có mặt hàng bị bỏ qua thì toast nêu số bỏ qua', async () => {
    (shopping.assignItems as jest.Mock).mockResolvedValue({ done: 1, skipped: 1 });
    await setup();
    await fireEvent(screen.getByRole('button', { name: 'Rau muống' }), 'longPress');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Thịt ba chỉ' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Phân công (2)' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Đức' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Giao việc' }));
    await waitFor(() => expect(useToastStore.getState().message).toBe('Đã giao 1 mặt hàng. Bỏ qua 1 mặt hàng đã mua.'));
  });

  it('sheet có "Bỏ phân công" khi có mặt hàng đã giao; chọn nó gọi assignItems với null', async () => {
    (shopping.assignItems as jest.Mock).mockResolvedValue({ done: 1, skipped: 0 });
    await setup();
    await fireEvent(screen.getByRole('button', { name: 'Hành lá' }), 'longPress');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Rau muống' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Phân công (2)' }));
    expect(screen.getByText('Trả 1 mặt hàng về Cần mua')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Bỏ phân công' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Giao việc' }));
    await waitFor(() => expect(shopping.assignItems).toHaveBeenCalledWith('s1', [items[0], items[3]], null));
  });

  it('lỗi 403 hiện dialog "Không có quyền" với nút "Đã hiểu"', async () => {
    (shopping.assignItems as jest.Mock).mockRejectedValue(new ApiError({ kind: 'http', status: 403, code: 4030, message: 'forbidden' }));
    await setup();
    await selectTwo();
    await fireEvent.press(screen.getByRole('button', { name: 'Phân công (2)' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Đức' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Giao việc' }));
    expect(await screen.findByText('Bạn không có quyền thực hiện thao tác này.')).toBeTruthy();
    expect(screen.getByText('Không có quyền')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Đã hiểu' }));
    expect(screen.queryByText('Không có quyền')).toBeNull();
  });

  it('mất kết nối: báo lỗi trong sheet và giữ nguyên lựa chọn', async () => {
    (shopping.assignItems as jest.Mock).mockRejectedValue(new ApiError({ kind: 'network', message: 'offline' }));
    await setup();
    await selectTwo();
    await fireEvent.press(screen.getByRole('button', { name: 'Phân công (2)' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Đức' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Giao việc' }));
    expect(await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    expect(screen.getByText('Giao 2 mặt hàng cho')).toBeTruthy();
    expect(screen.getByText('Đã chọn 2')).toBeTruthy();
  });
});

describe('UC08-B Hiển thị người được giao', () => {
  it('mặt hàng đã giao hiện "Giao cho Đức" và avatar chữ "Đ"', async () => {
    await setup();
    expect(screen.getByText('Giao cho Đức')).toBeTruthy();
    expect(screen.getByText('Đ')).toBeTruthy();
  });
});
