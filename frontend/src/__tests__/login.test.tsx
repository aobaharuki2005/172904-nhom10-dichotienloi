import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Login from '@/app/login';
import * as auth from '@/features/auth/login';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(() => ({})),
}));
jest.mock('@/features/auth/login', () => ({
  ...jest.requireActual('@/features/auth/login'),
  login: jest.fn(),
}));

const login = auth.login as jest.Mock;
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

async function setup() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <Login />
    </SafeAreaProvider>,
  );
}
const type = async (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
const submit = async () => fireEvent.press(screen.getByRole('button', { name: 'Đăng nhập' }));

describe('UC02 · A2 Đăng nhập', () => {
  it('điền sẵn email khi đi từ UC01 · E01', async () => {
    jest.requireMock('expo-router').useLocalSearchParams.mockReturnValueOnce({ email: 'lan@example.com' });
    await setup();
    expect(screen.getByLabelText('Email').props.value).toBe('lan@example.com');
  });

  beforeEach(() => jest.clearAllMocks());

  it('nút Đăng nhập tắt cho tới khi nhập đủ email và mật khẩu', async () => {
    await setup();
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeDisabled();
    await type('Email', 'hieu@example.com');
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeDisabled();
    await type('Mật khẩu', 'MatKhau123');
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
  });

  it('ghi nhớ đăng nhập mặc định bật và được truyền vào login', async () => {
    login.mockResolvedValue(undefined);
    await setup();
    expect(screen.getByRole('checkbox', { name: 'Ghi nhớ đăng nhập' })).toBeChecked();
    await type('Email', 'hieu@example.com');
    await type('Mật khẩu', 'MatKhau123');
    await submit();
    expect(login).toHaveBeenCalledWith('hieu@example.com', 'MatKhau123', true);

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Ghi nhớ đăng nhập' }));
    await submit();
    expect(login).toHaveBeenLastCalledWith('hieu@example.com', 'MatKhau123', false);
  });

  it('nút hiện/ẩn đổi chế độ che mật khẩu', async () => {
    await setup();
    expect(screen.getByLabelText('Mật khẩu').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(screen.getByLabelText('Mật khẩu').props.secureTextEntry).toBe(false);
    expect(screen.getByRole('button', { name: 'Ẩn mật khẩu' })).toBeTruthy();
  });

  it('hiện trạng thái đang tải và chặn gửi lặp khi đang đăng nhập', async () => {
    let resolve!: () => void;
    login.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    await setup();
    await type('Email', 'a@b.c');
    await type('Mật khẩu', 'x');
    await submit();
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeBusy();
    await submit();
    expect(login).toHaveBeenCalledTimes(1);
    resolve();
  });

  it('E01: sai thông tin hiện MSG05 và cho thử lại', async () => {
    login.mockRejectedValue({ kind: 'invalid' });
    await setup();
    await type('Email', 'a@b.c');
    await type('Mật khẩu', 'sai');
    await submit();
    expect(await screen.findByText('Email hoặc mật khẩu không đúng.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
  });

  it('E02: khóa tạm hiện MSG06 (15 phút) và tắt nút cho tới khi đổi email', async () => {
    login.mockRejectedValue({ kind: 'locked', minutes: 15 });
    await setup();
    await type('Email', 'a@b.c');
    await type('Mật khẩu', 'sai');
    await submit();
    expect(await screen.findByText('Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeDisabled();
    await type('Email', 'c@d.e');
    expect(screen.queryByText(/sai quá nhiều lần/)).toBeNull();
  });

  it('E03b: chưa xác thực hiện hộp thoại MSG34, Nhập mã xác thực sang UC01', async () => {
    login.mockRejectedValue({ kind: 'unverified' });
    await setup();
    await type('Email', 'Lan@Example.com');
    await type('Mật khẩu', 'MatKhau123');
    await submit();
    expect(await screen.findByText('Tài khoản chưa xác thực')).toBeTruthy();
    expect(
      screen.getByText('Tài khoản chưa được xác thực. Vui lòng nhập mã xác thực đã được gửi tới lan@example.com để kích hoạt tài khoản.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Nhập mã xác thực' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/verify', params: { email: 'lan@example.com' } });
  });

  it('E03b: Để sau đóng hộp thoại', async () => {
    login.mockRejectedValue({ kind: 'unverified' });
    await setup();
    await type('Email', 'lan@example.com');
    await type('Mật khẩu', 'MatKhau123');
    await submit();
    await fireEvent.press(await screen.findByRole('button', { name: 'Để sau' }));
    await waitFor(() => expect(screen.queryByText('Tài khoản chưa xác thực')).toBeNull());
  });

  it('mất kết nối hiện MSG33', async () => {
    login.mockRejectedValue({ kind: 'offline' });
    await setup();
    await type('Email', 'a@b.c');
    await type('Mật khẩu', 'x');
    await submit();
    expect(await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
  });

  it('điều hướng: Quên mật khẩu, Tạo tài khoản, Quay lại', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Quên mật khẩu?' }));
    expect(router.push).toHaveBeenLastCalledWith('/forgot-password');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(router.push).toHaveBeenLastCalledWith('/register');
    await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(router.back).toHaveBeenCalled();
  });
});
