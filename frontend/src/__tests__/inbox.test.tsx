import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Inbox from '@/app/inbox';
import * as account from '@/features/account/account';

jest.mock('@/features/account/account', () => ({
  listNotifications: jest.fn(),
  markNotificationsRead: jest.fn(),
}));

const listNotifications = account.listNotifications as jest.Mock;
const markNotificationsRead = account.markNotificationsRead as jest.Mock;
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);
const notification = (id: string, readAt: string | null = null) => ({
  id, title: `Tiêu đề ${id}`, body: 'Nội dung thông báo', type: 'expiry_reminder', readAt, createdAt: '2026-11-29T08:15:00+07:00',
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
});
