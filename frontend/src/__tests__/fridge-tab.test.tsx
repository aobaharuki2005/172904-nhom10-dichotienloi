import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import FridgeScreen from '@/app/(app)/fridge';
import { useCatalog } from '@/features/catalog/queries';
import { EMPTY_FILTER } from '@/features/fridge/fridge';
import { usePantry, usePantryLots, usePantryTotals } from '@/features/fridge/queries';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}), useFocusEffect: jest.fn() }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors'), useSessionStore: (sel: any) => sel({ session: { userId: 'u-hieu' } }) }));
jest.mock('@/features/home/TabHeader', () => {
  const { Text } = jest.requireActual('react-native');
  return { TabHeader: ({ title }: { title: string }) => <Text>{title}</Text> };
});
jest.mock('@/features/fridge/queries', () => ({ usePantry: jest.fn(), usePantryTotals: jest.fn(), usePantryLots: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ useCatalog: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const catalog = {
  units: [
    { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1 },
    { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000 },
    { id: 'u-bia', name: 'bìa', dimension: 'count', factorToBase: 1 },
    { id: 'u-qua', name: 'quả', dimension: 'count', factorToBase: 1 },
  ],
  categories: [
    { id: 'cat-rau', name: 'Rau củ' },
    { id: 'cat-khac', name: 'Thực phẩm khác' },
  ],
};

const groups = [
  { foodId: 'f-dau', name: 'Đậu phụ', dimension: 'count', baseQuantity: 2, nearestExpiresOn: '2025-12-07', latestIntakeAt: '2025-12-01T00:00:00Z', expiryState: 'expired', lotCount: 1, locations: ['chill'] },
  { foodId: 'f-ca', name: 'Cà chua', dimension: 'mass', baseQuantity: 1000, nearestExpiresOn: '2025-12-09', latestIntakeAt: '2025-12-02T00:00:00Z', expiryState: 'expiring', lotCount: 2, locations: ['crisper'] },
  { foodId: 'f-trung', name: 'Trứng gà', dimension: 'count', baseQuantity: 10, nearestExpiresOn: '2025-12-15', latestIntakeAt: '2025-12-03T00:00:00Z', expiryState: 'fresh', lotCount: 1, locations: ['chill'] },
];
const lots = [
  { id: 'lot1', foodId: 'f-dau', name: 'Đậu phụ', unitId: 'u-bia', dimension: 'count' },
  { id: 'lot2', foodId: 'f-ca', name: 'Cà chua', unitId: 'u-kg', dimension: 'mass' },
  { id: 'lot3', foodId: 'f-trung', name: 'Trứng gà', unitId: 'u-qua', dimension: 'count' },
];
const totalFacets = {
  location: { chill: 2, crisper: 2 },
  expiryState: { fresh: 1, expiring: 2, expired: 1 },
  categoryId: { 'cat-rau': 3, 'cat-khac': 1 },
};

const query = (data: any, extra: object = {}) => ({ data, isLoading: false, isError: false, isSuccess: true, refetch: jest.fn(), ...extra });

async function setup(opts: { pantry?: any; totals?: any; lots?: any } = {}) {
  (useCatalog as jest.Mock).mockReturnValue({ data: catalog });
  (usePantry as jest.Mock).mockReturnValue(opts.pantry ?? query({ groups, facets: totalFacets }));
  (usePantryTotals as jest.Mock).mockReturnValue(opts.totals ?? query({ groups, facets: totalFacets }));
  (usePantryLots as jest.Mock).mockReturnValue(opts.lots ?? query(lots));
  return await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}>
        <FridgeScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2025-12-08T12:00:00+07:00'));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('UC12 · A1 Tab Tủ lạnh', () => {
  it('dải thống kê lấy số từ facets: tổng lô, sắp hết hạn, đã hết hạn', async () => {
    await setup();
    expect(screen.getByText('lô thực phẩm')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('sắp hết hạn')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('đã hết hạn')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
  });

  it('danh sách hiện tên, dòng hạn, lượng và chip trạng thái', async () => {
    await setup();
    expect(screen.getByText('Đậu phụ')).toBeTruthy();
    expect(screen.getByText('HSD 07/12 · quá hạn 1 ngày')).toBeTruthy();
    expect(screen.getByText('2 bìa')).toBeTruthy();
    expect(screen.getByText('Cà chua')).toBeTruthy();
    expect(screen.getByText('2 lô · HSD gần nhất 09/12 · còn 1 ngày')).toBeTruthy();
    expect(screen.getByText('1 kg')).toBeTruthy();
    expect(screen.getByText('Sắp hết hạn')).toBeTruthy();
    expect(screen.getByText('Đã hết hạn')).toBeTruthy();
    expect(screen.getByText('Còn hạn')).toBeTruthy();
  });

  it('chạm một thực phẩm mở /pantry-food với đúng tham số', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Cà chua' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/pantry-food', params: { foodId: 'f-ca', dimension: 'mass', name: 'Cà chua' } });
  });

  it('chạm tab "Ngăn rau củ" lọc theo vị trí và đánh dấu tab đang chọn', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Ngăn rau củ' }));
    expect(usePantry).toHaveBeenLastCalledWith({ ...EMPTY_FILTER, locations: ['crisper'] }, 'expiry');
    expect(screen.getByRole('button', { name: 'Ngăn rau củ', selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tất cả', selected: false })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tất cả' }));
    expect(usePantry).toHaveBeenLastCalledWith(EMPTY_FILTER, 'expiry');
  });

  it('tủ có thực phẩm hiện hàng điều khiển sắp xếp và nút bộ lọc', async () => {
    await setup();
    expect(screen.getByRole('button', { name: 'Sắp xếp: Hạn gần nhất' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bộ lọc' })).toBeTruthy();
  });

  it('chọn "Tên A → Z" trong sheet sắp xếp làm usePantry nhận name', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Sắp xếp: Hạn gần nhất' }));
    await waitFor(() => expect(screen.getByText('Danh sách thực phẩm trong tủ')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Tên A → Z' }));
    expect(usePantry).toHaveBeenLastCalledWith(EMPTY_FILTER, 'name');
    expect(screen.getByRole('button', { name: 'Sắp xếp: Tên A → Z' })).toBeTruthy();
  });

  it('chọn "Rau củ (3)" và Áp dụng làm usePantry nhận categoryIds; chạm thẻ để bỏ điều kiện', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Bộ lọc' }));
    await waitFor(() => expect(screen.getByText('Áp dụng cho thực phẩm trong tủ lạnh')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Rau củ (3)' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(usePantry).toHaveBeenLastCalledWith({ ...EMPTY_FILTER, categoryIds: ['cat-rau'] }, 'expiry');
    expect(screen.getByRole('button', { name: 'Rau củ ×' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Rau củ ×' }));
    expect(usePantry).toHaveBeenLastCalledWith(EMPTY_FILTER, 'expiry');
    expect(screen.queryByRole('button', { name: 'Rau củ ×' })).toBeNull();
  });

  it('bảng lọc giữ nháp tới khi Áp dụng; Xóa bộ lọc đặt lại và áp dụng luôn', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Bộ lọc' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Đã hết hạn' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    expect(usePantry).toHaveBeenLastCalledWith(EMPTY_FILTER, 'expiry');
    expect(screen.queryByText('Áp dụng cho thực phẩm trong tủ lạnh')).toBeNull();
  });

  it('bộ lọc không khớp thực phẩm nào hiện E04 và nút Xóa bộ lọc', async () => {
    await setup({ pantry: query({ groups: [], facets: { location: {}, expiryState: {}, categoryId: {} } }) });
    expect(screen.getByText('Không có thực phẩm nào khớp bộ lọc.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    expect(usePantry).toHaveBeenLastCalledWith(EMPTY_FILTER, 'expiry');
  });

  it('tủ trống hiện đúng câu và không có hàng điều khiển', async () => {
    await setup({ totals: query({ groups: [], facets: { location: {}, expiryState: {}, categoryId: {} } }), pantry: query({ groups: [], facets: { location: {}, expiryState: {}, categoryId: {} } }) });
    expect(screen.getByText('Tủ lạnh đang trống')).toBeTruthy();
    expect(screen.getByText('Thêm thực phẩm hoặc cất hàng vừa mua để bắt đầu theo dõi hạn dùng.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Sắp xếp/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bộ lọc' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tất cả' })).toBeNull();
  });

  it('lỗi tải hiện MSG33; Thử lại gọi tải lại mọi truy vấn', async () => {
    const client = new QueryClient();
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    (useCatalog as jest.Mock).mockReturnValue({ data: catalog });
    (usePantry as jest.Mock).mockReturnValue(query(undefined, { isSuccess: false, isError: true }));
    (usePantryTotals as jest.Mock).mockReturnValue(query(undefined, { isSuccess: false, isError: true }));
    (usePantryLots as jest.Mock).mockReturnValue(query([]));
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <QueryClientProvider client={client}>
          <FridgeScreen />
        </QueryClientProvider>
      </SafeAreaProvider>,
    );
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(invalidate).toHaveBeenCalled();
  });
});
