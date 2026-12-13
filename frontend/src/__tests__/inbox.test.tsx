import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router } from 'expo-router';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Inbox from '@/app/inbox';
import * as account from '@/features/account/account';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@/features/account/account', () => ({
  listNotifications: jest.fn(),
  markNotificationsRead: jest.fn(),
}));

const listNotifications = account.listNotifications as jest.Mock;
const markNotificationsRead = account.markNotificationsRead as jest.Mock;
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => render(
  <QueryClientProvider client={new QueryClient()}><SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider></QueryClientProvider>,
);
const notification = (id: string, readAt: string | null = null, extra: Partial<{ type: string; title: string }> = {}) => ({
  id, title: `Tiêu đề ${id}`, body: 'Nội dung thông báo', type: 'activity', readAt, createdAt: new Date().toISOString(), ...extra,
});

describe('UC04 · Hộp thư thông báo', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    markNotificationsRead.mockResolvedValue(undefined);
  });

  it('tải danh sách, hiển thị nội dung và đánh dấu trực quan thông báo chưa đọc', async () => {
    listNotifications.mockResolvedValue({ items: [notification('n1'), notification('n2', '2026-11-28T10:00:00Z')] });
    await wrap(<Inbox />);
    expect(await screen.findByText('Tiêu đề n1')).toBeTruthy();
    expect(screen.getAllByText('Nội dung thông báo')).toHaveLength(2);
    expect(screen.getByLabelText('Thông báo chưa đọc: Tiêu đề n1')).toBeTruthy();
    expect(screen.getByLabelText('Thông báo đã đọc: Tiêu đề n2')).toBeTruthy();
    expect(listNotifications).toHaveBeenCalledWith(undefined);
  });

  it('nhấn thông báo chưa đọc gọi mark và chuyển trạng thái sang đã đọc lạc quan', async () => {
    listNotifications.mockResolvedValue({ items: [notification('n1')] });
    await wrap(<Inbox />);
    const row = await screen.findByLabelText('Thông báo chưa đọc: Tiêu đề n1');
    await fireEvent.press(row);
    await waitFor(() => expect(markNotificationsRead).toHaveBeenCalledWith(['n1']));
    expect(await screen.findByLabelText('Thông báo đã đọc: Tiêu đề n1')).toBeTruthy();
  });

  it('đánh dấu tất cả gửi đúng ID của các thông báo chưa đọc', async () => {
    listNotifications.mockResolvedValue({ items: [notification('n1'), notification('n2'), notification('n3', '2026-11-28T10:00:00Z')] });
    await wrap(<Inbox />);
    await screen.findByText('Tiêu đề n1');
    await fireEvent.press(screen.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }));
    await waitFor(() => expect(markNotificationsRead).toHaveBeenCalledWith(['n1', 'n2']));
  });

  it('hiện lỗi tải và thử lại gọi lại API', async () => {
    listNotifications.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ items: [], nextCursor: null });
    await wrap(<Inbox />);
    expect(await screen.findByText('Không thể tải thông báo. Vui lòng thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(listNotifications).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Bạn chưa có thông báo nào.')).toBeTruthy();
  });

  it('nhóm theo ngày: thông báo hôm nay dưới tiêu đề "Hôm nay", hôm qua dưới "Hôm qua"', async () => {
    const yesterday = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    listNotifications.mockResolvedValue({ items: [notification('n1'), { ...notification('n2'), createdAt: yesterday }] });
    await wrap(<Inbox />);
    expect(await screen.findByText('Hôm nay')).toBeTruthy();
    expect(screen.getByText('Hôm qua')).toBeTruthy();
  });

  it('chạm thông báo nhắc hạn: đánh dấu đã đọc, làm mới chuông và mở danh sách sắp hết hạn', async () => {
    listNotifications.mockResolvedValue({ items: [notification('n1', null, { type: 'expiry', title: 'Nhắc hạn thực phẩm' })] });
    await wrap(<Inbox />);
    await fireEvent.press(await screen.findByLabelText('Thông báo chưa đọc: Nhắc hạn thực phẩm'));
    await waitFor(() => expect(markNotificationsRead).toHaveBeenCalledWith(['n1']));
    expect(router.push).toHaveBeenCalledWith('/expiring');
  });

  it('chạm "Báo cáo đã sẵn sàng" mở Thống kê, thông báo phân công mở Mua sắm, loại khác không chuyển màn', async () => {
    listNotifications.mockResolvedValue({ items: [
      notification('r', null, { title: 'Báo cáo đã sẵn sàng' }),
      notification('a', null, { type: 'assignment', title: 'Phân công mua sắm' }),
      notification('o', null, { title: 'Thành viên mới' }),
    ] });
    await wrap(<Inbox />);
    await fireEvent.press(await screen.findByLabelText('Thông báo chưa đọc: Báo cáo đã sẵn sàng'));
    expect(router.push).toHaveBeenLastCalledWith('/statistics');
    await fireEvent.press(screen.getByLabelText('Thông báo chưa đọc: Phân công mua sắm'));
    expect(router.push).toHaveBeenLastCalledWith('/shopping');
    (router.push as jest.Mock).mockClear();
    await fireEvent.press(screen.getByLabelText('Thông báo chưa đọc: Thành viên mới'));
    expect(router.push).not.toHaveBeenCalled();
  });

  it('chạm thông báo đã đọc vẫn mở màn đích nhưng không gọi lại mark', async () => {
    listNotifications.mockResolvedValue({ items: [notification('n1', '2026-11-28T10:00:00Z', { type: 'expiry', title: 'Nhắc hạn thực phẩm' })] });
    await wrap(<Inbox />);
    await fireEvent.press(await screen.findByLabelText('Thông báo đã đọc: Nhắc hạn thực phẩm'));
    expect(router.push).toHaveBeenCalledWith('/expiring');
    expect(markNotificationsRead).not.toHaveBeenCalled();
  });
});

it('mở đúng job AI đã hoàn tất từ hộp thư', async () => {
  jest.clearAllMocks();
  listNotifications.mockResolvedValue({ items: [{
    ...notification('ai', '2026-12-13T10:00:00Z', { title: 'Gợi ý món ăn đã sẵn sàng' }),
    spaceId: 's1', entityId: 'j1',
  }] });
  await wrap(<Inbox />);
  await fireEvent.press(await screen.findByLabelText('Thông báo đã đọc: Gợi ý món ăn đã sẵn sàng'));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/ai-recommendation', params: { spaceId: 's1', jobId: 'j1' },
  });
});
