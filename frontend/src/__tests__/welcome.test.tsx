import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Welcome from '@/app/index';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

async function renderWelcome() {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <Welcome />
    </SafeAreaProvider>,
  );
}

describe('UC02 · A1 Màn chào', () => {
  beforeEach(() => jest.clearAllMocks());

  it('hiển thị tên, khẩu hiệu và hai nút theo hi-fi', async () => {
    await renderWelcome();
    expect(screen.getByText('Đi chợ tiện lợi')).toBeTruthy();
    expect(screen.getByText('Cùng gia đình đi chợ, giữ tủ lạnh gọn gàng và bớt lãng phí.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tạo tài khoản' })).toBeTruthy();
  });

  it('Đăng nhập mở màn đăng nhập, Tạo tài khoản mở đăng ký', async () => {
    await renderWelcome();
    await fireEvent.press(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(router.push).toHaveBeenLastCalledWith('/login');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(router.push).toHaveBeenLastCalledWith('/register');
  });
});
