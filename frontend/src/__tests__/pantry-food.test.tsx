import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PantryFoodScreen from '@/app/pantry-food';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ foodId: 'f-ca-chua', dimension: 'mass', name: 'Cà chua' }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/fridge/queries', () => ({ useFoodLots: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ useCatalog: jest.fn() }));
jest.mock('@/features/fridge/LotActions', () => ({ LotActions: () => null }));
jest.mock('@/features/shared/format', () => ({
  ...jest.requireActual('@/features/shared/format'),
  todayVn: () => '2025-12-08',
}));

const { router } = jest.requireMock('expo-router');
const fridgeQueries = jest.requireMock('@/features/fridge/queries');
const catalogQueries = jest.requireMock('@/features/catalog/queries');

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = {
  categories: [],
  locations: [],
  units: [
    { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true },
    { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
  ],
};

function lot(over: Record<string, unknown>) {
  return {
    id: 'lot-x', foodId: 'f-ca-chua', name: 'Cà chua', unitId: 'u-kg', dimension: 'mass',
    initialQuantity: 1, remainingQuantity: 1, storageLocation: 'crisper', purchasedOn: '2025-12-05',
    expiresOn: '2025-12-09', expiryState: 'expiring', lifecycle: 'active', notes: '', version: 1, ...over,
  };
}

// Dữ liệu mẫu Cà chua: lô 0,4 kg HSD 09/12 và lô 0,6 kg HSD 14/12, cùng ngăn rau củ.
const caChua = [
  lot({ id: 'lot-a', remainingQuantity: 0.4, purchasedOn: '2025-12-05', expiresOn: '2025-12-09', expiryState: 'expiring' }),
  lot({ id: 'lot-b', remainingQuantity: 0.6, purchasedOn: '2025-12-07', expiresOn: '2025-12-14', expiryState: 'fresh' }),
];

async function setup(over: { lots?: any[]; isLoading?: boolean; isError?: boolean; refetch?: jest.Mock } = {}) {
  catalogQueries.useCatalog.mockReturnValue({ data: catalog });
  const refetch = over.refetch ?? jest.fn();
  fridgeQueries.useFoodLots.mockReturnValue({
    data: over.lots,
    isLoading: over.isLoading ?? false,
    isError: over.isError ?? false,
    refetch,
  });
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><PantryFoodScreen /></QueryClientProvider>
    </SafeAreaProvider>,
  );
  return { refetch };
}

beforeEach(() => { jest.clearAllMocks(); });

describe('UC12 · A2 Chi tiết thực phẩm', () => {
  it('header hiện tên thực phẩm và vị trí lưu trữ không trùng', async () => {
    await setup({ lots: caChua });
    expect(screen.getByText('Cà chua')).toBeTruthy();
    expect(screen.getByText('Ngăn rau củ')).toBeTruthy();
  });

  it('thẻ tổng hiện tổng lượng, số lô và hạn gần nhất theo lô đầu', async () => {
    await setup({ lots: caChua });
    expect(screen.getByText('Tổng còn')).toBeTruthy();
    expect(screen.getByText('1 kg · 2 lô')).toBeTruthy();
    expect(screen.getByText('Hạn gần nhất 09/12/2025 · còn 1 ngày')).toBeTruthy();
  });

  it('mỗi lô hiện dòng HSD, vị trí và ngày nhập, cụm hạn viết hoa, lượng và chip', async () => {
    await setup({ lots: caChua });
    expect(screen.getByText('Các lô · hạn sớm nhất được trừ trước')).toBeTruthy();
    expect(screen.getByText('Lô HSD 09/12/2025')).toBeTruthy();
    expect(screen.getByText('Ngăn rau củ · nhập 05/12/2025')).toBeTruthy();
    expect(screen.getByText('Còn 1 ngày')).toBeTruthy();
    expect(screen.getByText('0,4 kg')).toBeTruthy();
    expect(screen.getByText('Sắp hết hạn')).toBeTruthy();

    expect(screen.getByText('Lô HSD 14/12/2025')).toBeTruthy();
    expect(screen.getByText('Ngăn rau củ · nhập 07/12/2025')).toBeTruthy();
    expect(screen.getByText('Còn 6 ngày')).toBeTruthy();
    expect(screen.getByText('0,6 kg')).toBeTruthy();
    expect(screen.getByText('Còn hạn')).toBeTruthy();
  });

  it('ẩn lô không active', async () => {
    await setup({ lots: [...caChua, lot({ id: 'lot-c', remainingQuantity: 0, storageLocation: 'chill', expiresOn: '2025-12-20', lifecycle: 'consumed' })] });
    expect(screen.getByText('1 kg · 2 lô')).toBeTruthy();
    expect(screen.queryByText('Lô HSD 20/12/2025')).toBeNull();
    expect(screen.queryByText('Ngăn mát')).toBeNull();
  });

  it('lô đã hết hạn hiện cụm "Quá hạn" và chip đỏ', async () => {
    await setup({ lots: [lot({ id: 'lot-q', expiresOn: '2025-12-07', expiryState: 'expired', remainingQuantity: 0.5 })] });
    expect(screen.getByText('Quá hạn 1 ngày')).toBeTruthy();
    expect(screen.getByText('Đã hết hạn')).toBeTruthy();
    expect(screen.getByText('Hạn gần nhất 07/12/2025 · quá hạn 1 ngày')).toBeTruthy();
  });

  it('trạng thái rỗng khi không còn lô nào', async () => {
    await setup({ lots: [] });
    expect(screen.getByText('Thực phẩm này không còn trong tủ.')).toBeTruthy();
    expect(screen.queryByText('Tổng còn')).toBeNull();
  });

  it('đang tải hiện chỉ báo, không hiện nội dung', async () => {
    await setup({ lots: undefined, isLoading: true });
    expect(screen.queryByText('Tổng còn')).toBeNull();
    expect(screen.queryByText('Thực phẩm này không còn trong tủ.')).toBeNull();
    expect(screen.getByText('Cà chua')).toBeTruthy();
  });

  it('lỗi hiện MSG33 và nút Thử lại gọi refetch', async () => {
    const { refetch } = await setup({ lots: undefined, isError: true });
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    fireEvent.press(screen.getByText('Thử lại'));
    expect(refetch).toHaveBeenCalled();
  });

  it('nút quay lại gọi router.back', async () => {
    await setup({ lots: caChua });
    fireEvent.press(screen.getByLabelText('Quay lại'));
    expect(router.back).toHaveBeenCalled();
  });

  it('UC13: có nút Đã dùng ở thẻ tổng và nút ⋮ cho từng lô', async () => {
    await setup({ lots: caChua });
    expect(screen.getByRole('button', { name: 'Đã dùng' })).toBeTruthy();
    expect(screen.getAllByText('⋮')).toHaveLength(2);
  });
});
