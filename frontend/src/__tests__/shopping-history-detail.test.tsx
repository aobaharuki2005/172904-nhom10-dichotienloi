import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ShoppingHistoryDetail from '@/app/shopping-history-detail';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ id: 'l-old' }) }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/groups/queries', () => ({ useSpaceDetail: jest.fn() }));
jest.mock('@/features/shopping/queries', () => ({ useShoppingList: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const home = jest.requireMock('@/features/home/queries');
const catalogQ = jest.requireMock('@/features/catalog/queries');
const groupsQ = jest.requireMock('@/features/groups/queries');
const shoppingQ = jest.requireMock('@/features/shopping/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const at = new Date(2025, 11, 6, 9, 5).toISOString();
const list = { id: 'l-old', name: 'Đi chợ cuối tuần', plannedDate: '2025-12-06', status: 'completed', notes: '', version: 4, totalCost: 85000 };
const items = [
  { id: 'a', name: 'Rau muống', unitId: 'u-bo', quantity: 2, status: 'purchased', purchasedBy: 'u-duc', purchasedAt: at, unitPrice: 10000, version: 1 },
  { id: 'b', name: 'Cà chua', unitId: 'u-kg', quantity: 1, status: 'purchased', purchasedBy: 'u-hieu', purchasedAt: at, unitPrice: 25000, version: 1 },
  { id: 'c', name: 'Thịt ba chỉ', unitId: 'u-kg', quantity: 0.5, status: 'stocked', purchasedBy: null, purchasedAt: null, unitPrice: null, version: 1 },
];
const members = [
  { userId: 'u-hieu', role: 'leader', fullName: 'Hiếu', avatarObjectId: null },
  { userId: 'u-duc', role: 'member', fullName: 'Đức', avatarObjectId: null },
];

function setup(data: any = { list, items }) {
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', name: 'Nhóm Gia đình', kind: 'family' }, spaces: [] });
  shoppingQ.useShoppingList.mockReturnValue({ data, isLoading: false });
  groupsQ.useSpaceDetail.mockReturnValue({ data: { members }, isLoading: false });
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><ShoppingHistoryDetail /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  catalogQ.useCatalog.mockReturnValue({ data: { categories: [], units: [
    { id: 'u-bo', name: 'bó', dimension: 'count', factorToBase: 1, isBase: true },
    { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
  ], locations: [] } });
});

describe('UC08 · C2 Chi tiết lịch sử', () => {
  it('hiện tên danh sách, không gian, ngày mua, trạng thái Hoàn tất và tiến độ', async () => {
    await setup();
    expect(screen.getByText('Đi chợ cuối tuần')).toBeTruthy();
    expect(screen.getByText('Nhóm Gia đình')).toBeTruthy();
    expect(screen.getByText('Mua ngày 06/12/2025')).toBeTruthy();
    expect(screen.getByText('Hoàn tất')).toBeTruthy();
    expect(screen.getByText('3/3 đã mua')).toBeTruthy();
    expect(screen.getByText('Chỉ xem. Có thể sao chép thành danh sách mới bằng “Mua lại”.')).toBeTruthy();
  });

  it('dòng phụ hiện người mua, giờ mua và giá; thiếu dữ liệu thì bỏ phần đó', async () => {
    await setup();
    expect(screen.getByText('Đã mua bởi Đức · 09:05 · 20.000 ₫')).toBeTruthy();
    expect(screen.getByText('Đã mua bởi Hiếu · 09:05 · 25.000 ₫')).toBeTruthy();
    expect(screen.getByText('Thịt ba chỉ')).toBeTruthy();
    expect(screen.getByText('0,5 kg')).toBeTruthy();
    expect(screen.getByText('2 bó')).toBeTruthy();
  });

  it('có tổng chi tiêu khi totalCost > 0; không có ô đánh dấu', async () => {
    await setup();
    expect(screen.getByText('Tổng chi tiêu')).toBeTruthy();
    expect(screen.getByText('85.000 ₫')).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('không có tổng khi totalCost bằng 0', async () => {
    await setup({ list: { ...list, totalCost: 0 }, items });
    expect(screen.queryByText('Tổng chi tiêu')).toBeNull();
  });

  it('Mua lại chuyển sang màn sao chép với sourceId', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Mua lại' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-copy', params: { sourceId: 'l-old' } });
  });

  it('chưa có danh sách không hiện nút Mua lại', async () => {
    await setup({ list: undefined, items: [] });
    expect(screen.queryByRole('button', { name: 'Mua lại' })).toBeNull();
  });
});
