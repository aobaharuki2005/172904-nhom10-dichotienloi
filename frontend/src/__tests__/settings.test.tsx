import { fireEvent, render, waitFor } from '@testing-library/react-native';

import SettingsScreen from '@/app/settings';
import { getSettings, isAdministrator, saveSettings } from '@/features/account/account';

jest.mock('@/features/account/account', () => ({
  ...jest.requireActual('@/features/account/account'),
  getSettings: jest.fn(),
  isAdministrator: jest.fn(),
  saveSettings: jest.fn(),
}));

jest.mock('@/components/SubHeader', () => ({
  SubHeader: ({ title }: { title: string }) => {
    const { Text } = require('react-native');
    return <Text>{title}</Text>;
  },
}));

const initial = {
  reminderDays: 3,
  expiryNotifyOn: true,
  assignmentNotifyOn: true,
  activityNotifyOn: false,
  reminderRunAt: '08:00',
  defaultReminderDays: 3,
};

beforeEach(() => {
  jest.clearAllMocks();
  (getSettings as jest.Mock).mockResolvedValue(initial);
  (isAdministrator as jest.Mock).mockReturnValue(false);
  (saveSettings as jest.Mock).mockResolvedValue(undefined);
});

describe('UC04-B Cài đặt thông báo', () => {
  it('loads the initial settings', async () => {
    const screen = await render(<SettingsScreen />);
    expect(await screen.findByText('Cài đặt thông báo')).toBeTruthy();
    expect(await screen.findByText('3 ngày')).toBeTruthy();
    expect(screen.getByText('08:00')).toBeTruthy();
    expect(getSettings).toHaveBeenCalledTimes(1);
  });

  it('saves the selected reminder day immediately', async () => {
    const screen = await render(<SettingsScreen />);
    await screen.findByText('3 ngày');
    await fireEvent.press(screen.getByRole('button', { name: '5 ngày' }));
    await waitFor(() => expect(saveSettings).toHaveBeenCalledWith({ reminderDays: 5 }));
  });

  it('gửi kèm ngưỡng nhắc hiện tại khi chỉ đổi công tắc để backend không đặt lại về mặc định', async () => {
    const screen = await render(<SettingsScreen />);
    await screen.findByText('3 ngày');
    await fireEvent.press(screen.getByRole('switch', { name: 'Hoạt động nhóm' }));
    await waitFor(() => expect(saveSettings).toHaveBeenCalledWith({ reminderDays: 3, activityNotifyOn: true }));
  });

  it('keeps the slider enabled and its value when expiry reminders are off', async () => {
    const screen = await render(<SettingsScreen />);
    await screen.findByText('3 ngày');
    await fireEvent.press(screen.getByRole('switch', { name: 'Nhắc hạn dùng' }));
    await waitFor(() => expect(saveSettings).toHaveBeenCalledWith({ reminderDays: 3, expiryNotifyOn: false }));
    await fireEvent.press(screen.getByRole('button', { name: '4 ngày' }));
    await waitFor(() => expect(saveSettings).toHaveBeenLastCalledWith({ reminderDays: 4 }));
  });

  it('hides group notification toggles for administrators', async () => {
    (isAdministrator as jest.Mock).mockReturnValue(true);
    const screen = await render(<SettingsScreen />);
    await screen.findByText('3 ngày');
    expect(screen.queryByRole('switch', { name: 'Phân công mua sắm' })).toBeNull();
    expect(screen.queryByRole('switch', { name: 'Hoạt động nhóm' })).toBeNull();
  });

  it('rolls back the failed change and shows an error banner', async () => {
    (saveSettings as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    const screen = await render(<SettingsScreen />);
    await screen.findByText('3 ngày');
    await fireEvent.press(screen.getByRole('button', { name: '5 ngày' }));
    expect(await screen.findByText('Không thể lưu thay đổi. Vui lòng thử lại.')).toBeTruthy();
    expect(screen.getByText('3 ngày')).toBeTruthy();
  });

  it('shows MSG33 when saving without a connection', async () => {
    const { ApiError } = jest.requireActual('@/api/errors');
    (saveSettings as jest.Mock).mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    const screen = await render(<SettingsScreen />);
    await screen.findByText('3 ngày');
    await fireEvent.press(screen.getByRole('button', { name: '5 ngày' }));
    expect(await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
  });

  it('tải lần đầu mất mạng: MSG33 kèm Thử lại tải lại (g)', async () => {
    const { ApiError } = jest.requireActual('@/api/errors');
    (getSettings as jest.Mock).mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    const screen = await render(<SettingsScreen />);
    expect(await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('3 ngày')).toBeTruthy();
    expect(getSettings).toHaveBeenCalledTimes(2);
  });
});
