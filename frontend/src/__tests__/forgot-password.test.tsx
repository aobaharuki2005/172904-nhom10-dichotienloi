import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ForgotPassword from '@/app/forgot-password';
import * as passwordModule from '@/features/auth/password';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));
jest.mock('@/features/auth/password', () => ({
  ...jest.requireActual('@/features/auth/password'),
  requestPasswordReset: jest.fn(),
}));

const requestPasswordReset = passwordModule.requestPasswordReset as jest.Mock;
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const emailInput = () => screen.getByLabelText('Email *');
const submitButton = () => screen.getByRole('button', { name: 'Gửi mã' });

describe('UC03 · A1 Quên mật khẩu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('hiển thị tiêu đề, câu hướng dẫn, ô Email *, nút Gửi mã tắt khi rỗng', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ForgotPassword />
      </SafeAreaProvider>,
    );
    expect(screen.getByText('Quên mật khẩu')).toBeTruthy();
    expect(
      screen.getByText('Nhập email đã đăng ký. Nếu email tồn tại, chúng tôi sẽ gửi mã 6 chữ số để đặt lại mật khẩu.'),
    ).toBeTruthy();
    expect(emailInput()).toBeTruthy();
    expect(submitButton()).toBeDisabled();
  });

  it('1a: nhập email sai định dạng (abc) rồi bấm Gửi mã -> hiện lỗi và không gọi requestPasswordReset', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ForgotPassword />
      </SafeAreaProvider>,
    );
    await fireEvent.changeText(emailInput(), 'abc');
    await fireEvent.press(submitButton());
    expect(
      await screen.findByText('Email không hợp lệ: định dạng tên@miền.com, tối đa 100 ký tự.'),
    ).toBeTruthy();
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it('thành công: nhập hieu@example.com, bấm Gửi mã -> gọi requestPasswordReset và router.push', async () => {
    requestPasswordReset.mockResolvedValue(undefined);
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ForgotPassword />
      </SafeAreaProvider>,
    );
    await fireEvent.changeText(emailInput(), 'hieu@example.com');
    expect(submitButton()).toBeEnabled();
    await fireEvent.press(submitButton());
    await waitFor(() => expect(requestPasswordReset).toHaveBeenCalledWith('hieu@example.com'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/verify',
      params: { email: 'hieu@example.com', purpose: 'reset_password' },
    });
  });

  it('mất kết nối ({ kind: offline }): hiện banner PASSWORD_MSG.offline', async () => {
    requestPasswordReset.mockRejectedValue({ kind: 'offline' });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ForgotPassword />
      </SafeAreaProvider>,
    );
    await fireEvent.changeText(emailInput(), 'hieu@example.com');
    await fireEvent.press(submitButton());
    expect(
      await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.'),
    ).toBeTruthy();
  });
});
