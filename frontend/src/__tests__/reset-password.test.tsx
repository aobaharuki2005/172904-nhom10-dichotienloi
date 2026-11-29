import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ResetPassword from '@/app/reset-password';
import { PASSWORD_MSG, resetPassword } from '@/features/auth/password';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ email: 'hieu@example.com', resetToken: 'tok-1' }),
}));

jest.mock('@/features/auth/password', () => {
  const actual = jest.requireActual('@/features/auth/password');
  return {
    ...actual,
    resetPassword: jest.fn(),
  };
});

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

async function setup() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ResetPassword />
    </SafeAreaProvider>,
  );
}

describe('ResetPassword', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with instruction, fields and disabled button', async () => {
    await setup();
    expect(screen.getByText('Đặt mật khẩu mới')).toBeTruthy();
    expect(screen.getByText('Email đã được xác thực. Tạo mật khẩu mới cho hieu@example.com.')).toBeTruthy();
    expect(screen.getByText('8–32 ký tự, có chữ hoa, chữ thường và chữ số')).toBeTruthy();
    const btn = screen.getByRole('button', { name: 'Đặt lại mật khẩu' });
    expect(btn.props.accessibilityState?.disabled).toBe(true);
  });

  it('shows validation errors on weak password or mismatch, not calling resetPassword', async () => {
    await setup();
    const newPasswordInput = screen.getByLabelText('Mật khẩu mới *');
    const confirmInput = screen.getByLabelText('Xác nhận mật khẩu mới *');

    await fireEvent.changeText(newPasswordInput, 'abc');
    await fireEvent.changeText(confirmInput, 'def');

    const btn = screen.getByRole('button', { name: 'Đặt lại mật khẩu' });
    await fireEvent.press(btn);

    expect(await screen.findByText(/Mật khẩu mới không hợp lệ/)).toBeTruthy();
    expect(screen.getByText(PASSWORD_MSG.mismatch)).toBeTruthy();
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it('calls resetPassword successfully and navigates to login with notice', async () => {
    (resetPassword as jest.Mock).mockResolvedValueOnce(undefined);
    const { router } = require('expo-router');

    await setup();
    const newPasswordInput = screen.getByLabelText('Mật khẩu mới *');
    const confirmInput = screen.getByLabelText('Xác nhận mật khẩu mới *');

    await fireEvent.changeText(newPasswordInput, 'MatKhauMoi1');
    await fireEvent.changeText(confirmInput, 'MatKhauMoi1');

    const btn = screen.getByRole('button', { name: 'Đặt lại mật khẩu' });
    expect(btn).toBeEnabled();

    await fireEvent.press(btn);

    await waitFor(() => {
      expect(resetPassword).toHaveBeenCalledWith('hieu@example.com', 'tok-1', 'MatKhauMoi1');
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/login',
        params: { notice: 'Đã lưu thay đổi.' },
      });
    });
  });

  it('shows banner error on invalid token', async () => {
    (resetPassword as jest.Mock).mockRejectedValueOnce({
      kind: 'invalidToken',
      message: PASSWORD_MSG.resetInvalid,
    });

    await setup();
    const newPasswordInput = screen.getByLabelText('Mật khẩu mới *');
    const confirmInput = screen.getByLabelText('Xác nhận mật khẩu mới *');

    await fireEvent.changeText(newPasswordInput, 'MatKhauMoi1');
    await fireEvent.changeText(confirmInput, 'MatKhauMoi1');

    const btn = screen.getByRole('button', { name: 'Đặt lại mật khẩu' });
    await fireEvent.press(btn);

    expect(await screen.findByText(PASSWORD_MSG.resetInvalid)).toBeTruthy();
  });
});
