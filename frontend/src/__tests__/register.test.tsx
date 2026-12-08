import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Register from '@/app/register';
import * as auth from '@/features/auth/register';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@/features/auth/register', () => ({
  ...jest.requireActual('@/features/auth/register'),
  registerAccount: jest.fn(),
}));

const registerAccount = auth.registerAccount as jest.Mock;
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

async function setup() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <Register />
    </SafeAreaProvider>,
  );
}
const type = async (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
const fillAll = async (password = 'MatKhau123', confirm = 'MatKhau123') => {
  await type('Họ và tên *', 'Lan');
  await type('Email *', 'Lan@Example.com');
  await type('Mật khẩu *', password);
  await type('Xác nhận mật khẩu *', confirm);
};
const accept = async () => fireEvent.press(screen.getByRole('checkbox', { name: 'Tôi đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư.' }));
const submit = async () => fireEvent.press(screen.getByRole('button', { name: 'Tạo tài khoản' }));

describe('UC01 · 01 Tạo tài khoản', () => {
  beforeEach(() => jest.clearAllMocks());

  it('hiển thị đủ 4 nhãn, gợi ý mật khẩu và nút Tạo tài khoản tắt', async () => {
    await setup();
    expect(screen.getByLabelText('Họ và tên *')).toBeTruthy();
    expect(screen.getByLabelText('Email *')).toBeTruthy();
    expect(screen.getByLabelText('Mật khẩu *')).toBeTruthy();
    expect(screen.getByLabelText('Xác nhận mật khẩu *')).toBeTruthy();
    expect(screen.getByText('8–32 ký tự, có chữ hoa, chữ thường và chữ số')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tạo tài khoản' })).toBeDisabled();
  });

  it('nút bật khi điền đủ 4 ô và chọn điều khoản', async () => {
    await setup();
    await fillAll();
    expect(screen.getByRole('button', { name: 'Tạo tài khoản' })).toBeDisabled();
    await accept();
    expect(screen.getByRole('button', { name: 'Tạo tài khoản' })).toBeEnabled();
  });

  it('mật khẩu không hợp lệ hiện lỗi dưới ô Mật khẩu và không gọi API', async () => {
    await setup();
    await fillAll('abc', 'abc');
    await accept();
    await submit();
    expect(await screen.findByText('Mật khẩu không hợp lệ: 8–32 ký tự, có chữ hoa, chữ thường và chữ số.')).toBeTruthy();
    expect(registerAccount).not.toHaveBeenCalled();
  });

  it('xác nhận không khớp hiện lỗi dưới ô Xác nhận và không gọi API', async () => {
    await setup();
    await fillAll('MatKhau123', 'MatKhau124');
    await accept();
    await submit();
    expect(await screen.findByText('Xác nhận mật khẩu không hợp lệ: phải trùng với mật khẩu.')).toBeTruthy();
    expect(registerAccount).not.toHaveBeenCalled();
  });

  it('dữ liệu hợp lệ gọi registerAccount và chuyển sang xác thực OTP', async () => {
    registerAccount.mockResolvedValue(undefined);
    await setup();
    await fillAll();
    await accept();
    await submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/verify', params: { email: 'lan@example.com' } }));
    expect(registerAccount).toHaveBeenCalledTimes(1);
    expect(registerAccount).toHaveBeenCalledWith({
      fullName: 'Lan',
      email: 'Lan@Example.com',
      password: 'MatKhau123',
      confirm: 'MatKhau123',
    });
  });

  it('emailInUse hiện MSG03 dưới ô Email và nút đi tới đăng nhập', async () => {
    registerAccount.mockRejectedValue({ kind: 'emailInUse' });
    await setup();
    await fillAll();
    await accept();
    await submit();
    expect(await screen.findByText('Email này đã được sử dụng. Bạn có thể đăng nhập hoặc khôi phục mật khẩu.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Đăng nhập bằng email này' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/login', params: { email: expect.any(String) } });
  });

  it('rateLimited hiện Banner với số giây chờ', async () => {
    registerAccount.mockRejectedValue({ kind: 'rateLimited', wait: 60 });
    await setup();
    await fillAll();
    await accept();
    await submit();
    expect(await screen.findByText('Vui lòng chờ 60 giây trước khi yêu cầu gửi lại mã.')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('offline hiện Banner mất kết nối', async () => {
    registerAccount.mockRejectedValue({ kind: 'offline' });
    await setup();
    await fillAll();
    await accept();
    await submit();
    expect(await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
  });
});
