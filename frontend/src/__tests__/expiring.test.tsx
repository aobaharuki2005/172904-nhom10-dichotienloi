import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ExpiringScreen from '@/app/expiring';
import HomeScreen from '@/app/(app)/home';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/fridge/LotActions', () => ({ LotActions: () => null }));
jest.mock('@/features/fridge/queries', () => ({ useExpiringLots: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn(), useExpirySummary: jest.fn() }));
jest.mock('@/features/home/TabHeader', () => ({ TabHeader: () => null }));
jest.mock('@/features/shared/format', () => ({
  ...jest.requireActual('@/features/shared/format'),
  todayVn: () => '2025-12-08',
}));

const { router } = jest.requireMock('expo-router');
const fridgeQueries = jest.requireMock('@/features/fridge/queries');
const catalogQueries = jest.requireMock('@/features/catalog/queries');
const home = jest.requireMock('@/features/home/queries');

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = {
  units: [
    { id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1 },
    { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000 },
    { id: 'u-bia', name: 'bìa', dimension: 'count', factorToBase: 1 },
    { id: 'u-hop', name: 'hộp', dimension: 'count', factorToBase: 1 },
  ],
};

function lot(over: Record<string, unknown>) {
  return {
    id: 'l-x', foodId: 'f-x', name: 'Thực phẩm', unitId: 'u-g', dimension: 'mass', initialQuantity: 500, remainingQuantity: 500,
    storageLocation: 'fridge_chilled', purchasedOn: '2025-12-01', expiresOn: '2025-12-09', expiryState: 'expiring',
    lifecycle: 'active', notes: '', version: 1, ...over,
  };
}

const sampleLots = [
  lot({ id: 'l1', foodId: 'f1', name: 'Cá lóc', remainingQuantity: 500, expiresOn: '2025-12-09' }),
  lot({ id: 'l2', foodId: 'f2', name: 'Cà chua', remainingQuantity: 400, expiresOn: '2025-12-09' }),
  lot({ id: 'l3', foodId: 'f3', name: 'Dứa', remainingQuantity: 200, expiresOn: '2025-12-10' }),
  lot({ id: 'l4', foodId: 'f4', name: 'Sữa tươi', unitId: 'u-hop', dimension: 'count', remainingQuantity: 2, expiresOn: '2025-12-10' }),
  lot({ id: 'l5', foodId: 'f5', name: 'Thịt ba chỉ', remainingQuantity: 500, expiresOn: '2025-12-11' }),
  lot({ id: 'l6', foodId: 'f6', name: 'Đậu phụ', unitId: 'u-bia', dimension: 'count', remainingQuantity: 2, expiresOn: '2025-12-07', expiryState: 'expired' }),
];

function queryResult(over: Record<string, unknown> = {}) {
  return { data: { lots: sampleLots, facets: {} }, isLoading: false, isError: false, isSuccess: true, refetch: jest.fn(), ...over };
}

async function setup(result = queryResult()) {
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', kind: 'family', name: 'Nhóm Gia đình', role: 'leader' }, spaces: [] });
  catalogQueries.useCatalog.mockReturnValue({ data: catalog });
  fridgeQueries.useExpiringLots.mockReturnValue(result);
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><ExpiringScreen /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

const FOOD_NAMES = ['Cá lóc', 'Cà chua', 'Dứa', 'Sữa tươi', 'Thịt ba chỉ', 'Đậu phụ', 'Trứng gà'];

function foodRowNames(): string[] {
  const out: string[] = [];
  const walk = (node: any) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'Text' && node.props?.numberOfLines === 1) {
      const text = node.children?.join('');
      if (FOOD_NAMES.includes(text)) out.push(text);
    }
    (node.children ?? []).forEach(walk);
  };
  walk(screen.toJSON());
  return out;
}

beforeEach(() => jest.clearAllMocks());

describe('UC12 · B2 Sắp hết hạn', () => {
  it('chia hai nhóm với tiêu đề và số lô đúng', async () => {
    await setup();
    expect(screen.getByText('Sắp hết hạn (5)')).toBeTruthy();
    expect(screen.getByText('Đã hết hạn (1)')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Sắp hết hạn' })).toBeTruthy();
    expect(screen.getByText('Nhóm Gia đình · hôm nay 08/12/2025')).toBeTruthy();
  });

  it('dòng lô hiện HSD, còn/quá hạn, lượng theo đơn vị và chip chữ', async () => {
    await setup();
    expect(screen.getAllByText('HSD 09/12 · còn 1 ngày')).toHaveLength(2);
    expect(screen.getByText('HSD 07/12 · quá hạn 1 ngày')).toBeTruthy();
    expect(screen.getByText('400 g')).toBeTruthy();
    expect(screen.getByText('2 hộp')).toBeTruthy();
    expect(screen.getByText('2 bìa')).toBeTruthy();
    expect(screen.getAllByText('Sắp hết hạn').length).toBeGreaterThan(0);
    expect(screen.getByText('Đã hết hạn')).toBeTruthy();
  });

  it('giữ thứ tự theo API trong từng nhóm, nhóm đã hết hạn đứng sau', async () => {
    await setup();
    expect(foodRowNames()).toEqual(['Cá lóc', 'Cà chua', 'Dứa', 'Sữa tươi', 'Thịt ba chỉ', 'Đậu phụ']);
  });

  it('bỏ lô khác trạng thái và nhóm trống không hiện tiêu đề', async () => {
    await setup(queryResult({
      data: { lots: [lot({ id: 'l9', name: 'Trứng gà', expiryState: 'fresh' }), lot({ id: 'l8', name: 'Đậu phụ', unitId: 'u-bia', expiresOn: '2025-12-07', expiryState: 'expired' })], facets: {} },
    }));
    expect(screen.queryByText(/Sắp hết hạn \(/)).toBeNull();
    expect(screen.getByText('Đã hết hạn (1)')).toBeTruthy();
    expect(foodRowNames()).toEqual(['Đậu phụ']);
    expect(screen.queryByText('Trứng gà')).toBeNull();
  });

  it('trạng thái rỗng khi không có lô sắp hoặc đã hết hạn', async () => {
    await setup(queryResult({ data: { lots: [lot({ name: 'Trứng gà', expiryState: 'fresh' })], facets: {} } }));
    expect(screen.getByText('Không có thực phẩm sắp hết hạn')).toBeTruthy();
    expect(screen.getByText('Mọi thực phẩm trong tủ vẫn còn hạn.')).toBeTruthy();
    expect(screen.queryByText(/Sắp hết hạn \(/)).toBeNull();
  });

  it('lỗi mạng hiện MSG33 và nút Thử lại gọi refetch', async () => {
    const refetch = jest.fn();
    await setup(queryResult({ data: undefined, isSuccess: false, isError: true, refetch }));
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    fireEvent.press(screen.getByText('Thử lại'));
    expect(refetch).toHaveBeenCalled();
  });

  it('nút quay lại gọi router.back', async () => {
    await setup();
    fireEvent.press(screen.getByLabelText('Quay lại'));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('Trang chủ · hạn dùng trong tủ', () => {
  it('Xem tủ mở /expiring', async () => {
    home.useExpirySummary.mockReturnValue({ data: { previewLots: [{ id: 'l1', name: 'Đậu phụ', expiryState: 'expired', expiresOn: '2025-12-01' }] } });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <QueryClientProvider client={new QueryClient()}><HomeScreen /></QueryClientProvider>
      </SafeAreaProvider>,
    );
    fireEvent.press(screen.getByRole('button', { name: 'Xem tủ' }));
    expect(router.push).toHaveBeenCalledWith('/expiring');
  });
});
