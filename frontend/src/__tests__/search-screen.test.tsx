import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SearchScreen from '@/app/search';
import { MSG18, MSG33 } from '@/features/shared/messages';
import { ApiError } from '@/api';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useFocusEffect: jest.fn() }));
jest.mock('@/features/search/queries', () => ({ useSearch: jest.fn(), useReminderThreshold: jest.fn(() => 3) }));
jest.mock('@/features/catalog/queries', () => ({
  useCatalog: () => ({
    data: {
      categories: [{ id: 'c-rau', name: 'Rau củ' }, { id: 'c-khac', name: 'Thực phẩm khác' }],
      locations: [],
      units: [{ id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1, isBase: true }],
    },
  }),
}));

const { useSearch } = jest.requireMock('@/features/search/queries');
const { router } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const ok = (items: unknown[], extra: Record<string, unknown> = {}) => ({
  items, isPending: false, isError: false, hasNextPage: false, isFetchingNextPage: false, fetchNextPage: jest.fn(), refetch: jest.fn(),
  filterFacets: { categoryId: { 'c-rau': 3 }, location: {}, expiryState: {} }, ...extra,
});
const food = { id: 'f1', name: 'Cà chua bi', type: 'food', categoryId: 'c-rau', unitId: 'u-kg', defaultLocation: 'crisper', shelfLives: {} };
const recipe = { id: 'r1', name: 'Trứng xào cà chua', type: 'recipe' };
const lot = { id: 'l1', name: 'Cà chua', foodId: 'f9', type: 'lot', quantity: '0.4', unitId: 'u-kg', location: 'crisper', expiresOn: '2099-01-01' };

async function open() {
  await render(<SafeAreaProvider initialMetrics={metrics}><SearchScreen /></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useSearch.mockReturnValue(ok([]));
});

describe('UC20 · 02 Kết quả tìm kiếm', () => {
  it('chưa nhập gì thì chỉ hiện gợi ý', async () => {
    await open();
    expect(screen.getByText('Nhập tên thực phẩm hoặc món ăn để tìm.')).toBeTruthy();
  });

  it('gõ từ khóa gọi tìm kiếm sau khi làm trễ và hiện ba nhóm', async () => {
    useSearch.mockReturnValue(ok([lot, recipe, food]));
    await open();
    await act(async () => { fireEvent.changeText(screen.getByLabelText('Tìm kiếm'), 'ca chua'); });
    await waitFor(() => expect(useSearch).toHaveBeenLastCalledWith('ca chua', { categoryIds: [], locations: [], states: [] }));
    expect(screen.getByText('Trong tủ lạnh (1)')).toBeTruthy();
    expect(screen.getByText('Công thức (1)')).toBeTruthy();
    expect(screen.getByText('Danh mục thực phẩm (1)')).toBeTruthy();
    expect(screen.getByText('Rau củ · Thêm vào tủ')).toBeTruthy();
  });

  it('chạm lô, công thức và danh mục mở đúng màn', async () => {
    useSearch.mockReturnValue(ok([lot, recipe, food]));
    await open();
    await act(async () => { fireEvent.changeText(screen.getByLabelText('Tìm kiếm'), 'ca chua'); });
    await waitFor(() => expect(screen.getByText('Công thức (1)')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Cà chua' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/pantry-food', params: { foodId: 'f9', dimension: 'mass', name: 'Cà chua' } });
    await fireEvent.press(screen.getByRole('button', { name: 'Trứng xào cà chua' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 'r1' } });
    await fireEvent.press(screen.getByRole('button', { name: 'Cà chua bi' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/pantry-add', params: { foodId: 'f1' } });
  });

  it('không có kết quả hiện MSG18 và Xóa bộ lọc khi đang lọc', async () => {
    await open();
    await act(async () => { fireEvent.changeText(screen.getByLabelText('Tìm kiếm'), 'zzzz'); });
    await waitFor(() => expect(screen.getByText(MSG18)).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'Xóa bộ lọc' })).toBeNull();
  });

  it('mất kết nối hiện MSG33 và Thử lại', async () => {
    const refetch = jest.fn();
    useSearch.mockReturnValue(ok([], { isError: true, error: new ApiError({ status: 0, code: 0, message: 'x', isOffline: true } as never), refetch }));
    await open();
    await act(async () => { fireEvent.changeText(screen.getByLabelText('Tìm kiếm'), 'ca'); });
    await waitFor(() => expect(screen.getByText(MSG33)).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(refetch).toHaveBeenCalled();
  });
});

describe('UC20 · 03–04 Bộ lọc', () => {
  it('áp dụng bộ lọc hiện thẻ có × và bỏ thẻ thì bỏ lọc', async () => {
    useSearch.mockReturnValue(ok([lot]));
    await open();
    await act(async () => { fireEvent.changeText(screen.getByLabelText('Tìm kiếm'), 'ca chua'); });
    await fireEvent.press(screen.getByRole('button', { name: 'Bộ lọc' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Rau củ (3)' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sắp hết hạn' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(useSearch).toHaveBeenLastCalledWith('ca chua', { categoryIds: ['c-rau'], locations: [], states: ['expiring'] }));
    expect(screen.getByText('Rau củ ×')).toBeTruthy();
    expect(screen.getByText('Sắp hết hạn ×')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ lọc Rau củ' }));
    await waitFor(() => expect(useSearch).toHaveBeenLastCalledWith('ca chua', { categoryIds: [], locations: [], states: ['expiring'] }));
  });

  it('loại không có kết quả bị làm mờ và không chọn được', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Bộ lọc' }));
    expect(screen.getByRole('button', { name: 'Thực phẩm khác (0)' }).props.accessibilityState.disabled).toBe(true);
  });
});
