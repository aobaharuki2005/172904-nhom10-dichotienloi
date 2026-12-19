import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
import ShoppingScreen from '@/app/(app)/shopping';
import { useActiveSpace } from '@/features/home/queries';
import { useShoppingHistory, useShoppingLists } from '@/features/shopping/queries';
import * as shopping from '@/features/shopping/shopping';
import { formatVnd, todayVn } from '@/features/shared/format';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}), useFocusEffect: jest.fn() }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors'), useSessionStore: (sel: any) => sel({ session: { userId: 'u-hieu' } }) }));
jest.mock('@/features/home/TabHeader', () => {
  const { Text } = jest.requireActual('react-native');
  return { TabHeader: ({ title }: { title: string }) => <Text>{title}</Text> };
});
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/shopping/queries', () => ({ useShoppingLists: jest.fn(), useShoppingHistory: jest.fn() }));
jest.mock('@/features/shopping/shopping', () => ({ ...jest.requireActual('@/features/shopping/shopping'), createList: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const today = todayVn();
const lists = [
  { id: 'l1', name: 'Chợ đầu tuần', plannedDate: today, status: 'shopping', notes: '', version: 1, totalCost: 0, itemCount: 3, purchasedBy: [] },
  { id: 'l2', name: 'Đi chợ cuối tuần', plannedDate: '2025-12-13', status: 'draft', notes: '', version: 1, totalCost: 0, itemCount: 2, purchasedBy: [] },
];
const done = [
  { id: 'h1', name: 'Mua cho tuần 01/12', plannedDate: '2025-12-06', status: 'completed', notes: '', version: 3, totalCost: 185000, itemCount: 8, purchasedBy: [] },
  { id: 'h2', name: 'Chợ tháng 11', plannedDate: '2025-11-20', status: 'completed', notes: '', version: 2, totalCost: 60000, itemCount: 4, purchasedBy: [] },
];

async function setup(opts: { lists?: any; history?: any; client?: QueryClient } = {}) {
  (useActiveSpace as jest.Mock).mockReturnValue({ spaceId: 'g1', space: undefined, spaces: [] });
  (useShoppingLists as jest.Mock).mockReturnValue(opts.lists ?? { data: lists, isLoading: false, isError: false, refetch: jest.fn() });
  (useShoppingHistory as jest.Mock).mockReturnValue(opts.history ?? { data: done, isLoading: false, isError: false, refetch: jest.fn() });
  return await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={opts.client ?? new QueryClient()}>
        <ShoppingScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('UC08 · 01 Danh sách', () => {
  it('hiện thẻ danh sách với trạng thái, ngày "Hôm nay" và số mặt hàng', async () => {
    await setup();
    expect(screen.getByText('Chợ đầu tuần')).toBeTruthy();
    expect(screen.getByText('Đang mua')).toBeTruthy();
    expect(screen.getByText('Dự kiến mua: Hôm nay')).toBeTruthy();
    expect(screen.getByText('3 mặt hàng')).toBeTruthy();
    expect(screen.getByText('Dự kiến mua: 13/12/2025')).toBeTruthy();
    expect(screen.getByText('Đang lập')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tạo danh sách' })).toBeTruthy();
  });

  it('chạm thẻ mở chi tiết danh sách', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Chợ đầu tuần' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-list', params: { id: 'l1' } });
  });

  it('lỗi tải hiện MSG33; nút Thử lại tải lại mọi truy vấn (kể cả hồ sơ và không gian khi mở app lúc mất mạng)', async () => {
    const client = new QueryClient();
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    await setup({ lists: { data: undefined, isLoading: false, isError: true, refetch: jest.fn() }, client });
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Thử lại'));
    expect(invalidate).toHaveBeenCalled();
  });
});

describe('UC08 · C1 Lịch sử', () => {
  it('chuyển sang Lịch sử hiện nhóm theo tháng, ngày, số mặt hàng và tổng chi', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Lịch sử' }));
    expect(screen.getByText('Tháng 12/2025')).toBeTruthy();
    expect(screen.getByText('Tháng 11/2025')).toBeTruthy();
    expect(screen.getByText('06/12/2025 · 8 mặt hàng')).toBeTruthy();
    expect(screen.getByText(formatVnd(185000))).toBeTruthy();
    expect(screen.getByText(formatVnd(60000))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Mua cho tuần 01/12' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-history-detail', params: { id: 'h1' } });
  });

  it('giữ lịch sử đã tải khi lỗi trang tiếp theo và cho phép thử lại', async () => {
    const fetchNextPage = jest.fn();
    await setup({ history: {
      data: done, isError: true, isFetchNextPageError: true, hasNextPage: true,
      refetch: jest.fn(), fetchNextPage,
    } });
    await fireEvent.press(screen.getByRole('tab', { name: 'Lịch sử' }));
    expect(screen.getByText('Mua cho tuần 01/12')).toBeTruthy();
    expect(screen.getByText('Không thể tải thêm danh sách.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử tải thêm' }));
    expect(fetchNextPage).toHaveBeenCalledWith({ cancelRefetch: false });
  });

  it('lịch sử rỗng hiện E08 và nút Tạo danh sách mở tờ tạo', async () => {
    await setup({ history: { data: [], isLoading: false, isError: false, refetch: jest.fn() } });
    await fireEvent.press(screen.getByRole('tab', { name: 'Lịch sử' }));
    expect(screen.getByText('Chưa có danh sách nào hoàn tất')).toBeTruthy();
    expect(screen.queryByText('Tạo danh sách mới')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo danh sách' }));
    expect(screen.getByText('Tạo danh sách mới')).toBeTruthy();
  });
});

describe('UC08 · E01 tạo danh sách', () => {
  async function openSheet() {
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo danh sách' }));
    await waitFor(() => expect(screen.getByText('Tạo danh sách mới')).toBeTruthy());
  }

  it('tên trống hiện MSG01 và không gọi createList', async () => {
    await setup();
    await openSheet();
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo' }));
    expect(screen.getByText('Vui lòng nhập đầy đủ các trường bắt buộc.')).toBeTruthy();
    expect(shopping.createList).not.toHaveBeenCalled();
  });

  it('ngày quá khứ hiện MSG02 và không gọi createList', async () => {
    await setup();
    await openSheet();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách *'), 'Đi chợ');
    await fireEvent.changeText(screen.getByLabelText('Dự kiến mua *'), '01/01/2020');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo' }));
    expect(screen.getByText('Ngày dự kiến mua không hợp lệ: không được ở quá khứ.')).toBeTruthy();
    expect(shopping.createList).not.toHaveBeenCalled();
  });

  it('tạo thành công gọi createList, đóng tờ và mở chi tiết', async () => {
    (shopping.createList as jest.Mock).mockResolvedValue({ id: 'new1' });
    await setup();
    await openSheet();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách *'), '  Đi chợ Tết ');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo' }));
    await waitFor(() => expect(shopping.createList).toHaveBeenCalledWith('g1', { name: 'Đi chợ Tết', plannedDate: today }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-list', params: { id: 'new1' } }));
  });

  it('mất kết nối hiện MSG33 và giữ nguyên tên đã nhập', async () => {
    (shopping.createList as jest.Mock).mockRejectedValue(new ApiError({ kind: 'network', message: 'offline' }));
    await setup();
    await openSheet();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách *'), 'Đi chợ Tết');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo' }));
    await waitFor(() => expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy());
    expect(screen.getByDisplayValue('Đi chợ Tết')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('sửa tên hoặc ngày thì lỗi cũ trong tờ tạo mất đi', async () => {
    (shopping.createList as jest.Mock).mockRejectedValue(new ApiError({ kind: 'network', message: 'offline' }));
    await setup();
    await openSheet();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách *'), 'Đi chợ Tết');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo' }));
    expect(await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách *'), 'Đi chợ Tết 2');
    expect(screen.queryByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Tên danh sách *'), '');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo' }));
    expect(screen.getByText('Vui lòng nhập đầy đủ các trường bắt buộc.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tên danh sách *'), 'Đi chợ Tết 3');
    expect(screen.queryByText('Vui lòng nhập đầy đủ các trường bắt buộc.')).toBeNull();
  });

  it('"Hoặc tạo từ danh sách cũ" mở sao chép với danh sách hoàn tất gần nhất', async () => {
    await setup();
    await openSheet();
    await fireEvent.press(screen.getByText('Hoặc tạo từ danh sách cũ ›'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-copy', params: { sourceId: 'h1' } });
  });

  it('không có lịch sử thì ẩn liên kết tạo từ danh sách cũ', async () => {
    await setup({ history: { data: [], isLoading: false, isError: false, refetch: jest.fn() } });
    await openSheet();
    expect(screen.queryByText('Hoặc tạo từ danh sách cũ ›')).toBeNull();
  });
});
