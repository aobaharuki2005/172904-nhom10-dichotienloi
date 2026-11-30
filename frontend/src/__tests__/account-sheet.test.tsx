import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AccountSheet } from '@/features/home/AccountSheet';

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

async function setup(overrides: Partial<React.ComponentProps<typeof AccountSheet>> = {}) {
  const handlers = { onClose: jest.fn(), onLogout: jest.fn(), onProfile: jest.fn(), onStats: jest.fn() };
  const props = { visible: true, name: 'Hiếu', subtitle: 'Trưởng nhóm · Nhóm Gia đình', ...handlers, ...overrides };
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <AccountSheet {...props} />
    </SafeAreaProvider>,
  );
  return handlers;
}

describe('UC02 · B1 Menu tài khoản', () => {
  it('hiển thị tên, phụ đề và đủ 5 lựa chọn', async () => {
    await setup();
    expect(screen.getByText('Hiếu')).toBeTruthy();
    expect(screen.getByText('Trưởng nhóm · Nhóm Gia đình')).toBeTruthy();
    for (const label of ['Hồ sơ cá nhân', 'Cài đặt', 'Đổi mật khẩu', 'Thống kê', 'Đăng xuất']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
  });

  it('quản trị viên: không có onStats thì ẩn Thống kê', async () => {
    await setup({ onStats: undefined });
    expect(screen.queryByRole('button', { name: 'Thống kê' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeTruthy();
  });

  it('bấm Đăng xuất gọi onLogout đúng 1 lần', async () => {
    const { onLogout } = await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('bấm nút Đóng gọi onClose', async () => {
    const { onClose } = await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Đóng' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('bấm Hồ sơ cá nhân gọi onProfile', async () => {
    const { onProfile } = await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Hồ sơ cá nhân' }));
    expect(onProfile).toHaveBeenCalledTimes(1);
  });

  it('bấm Hồ sơ cá nhân không lỗi khi không truyền onProfile', async () => {
    await setup({ onProfile: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Hồ sơ cá nhân' }));
    expect(screen.getByRole('button', { name: 'Hồ sơ cá nhân' })).toBeTruthy();
  });

  it('visible=false thì không hiển thị nội dung', async () => {
    await setup({ visible: false });
    expect(screen.queryByText('Hiếu')).toBeNull();
    expect(screen.queryByText('Đăng xuất')).toBeNull();
  });
});
