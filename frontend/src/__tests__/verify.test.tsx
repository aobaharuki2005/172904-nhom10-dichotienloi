import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Verify from '@/app/verify';
import * as auth from '@/features/auth/register';

let mockSearchParams: { email: string; purpose?: string } = { email: 'lan@example.com' };

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => mockSearchParams,
}));
jest.mock('@/features/auth/register', () => ({
  ...jest.requireActual('@/features/auth/register'),
  verifyOtp: jest.fn(),
  verifyResetOtp: jest.fn(),
  resendOtp: jest.fn(),
}));

const verifyOtp = auth.verifyOtp as jest.Mock;
const verifyResetOtp = auth.verifyResetOtp as jest.Mock;
const resendOtp = auth.resendOtp as jest.Mock;
const mockRouterReplace = router.replace as jest.Mock;

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const EXPIRED = 'Mã đã hết hạn. Hãy yêu cầu mã mới để tiếp tục.';
const WRONG = 'Mã xác thực không đúng hoặc đã hết hiệu lực.';

async function setup() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <Verify />
    </SafeAreaProvider>,
  );
}
const input = () => screen.getByLabelText('Mã xác thực');
const type = async (value: string) => fireEvent.changeText(input(), value);
const advance = async (seconds: number) => {
  await act(async () => {
    jest.advanceTimersByTime(seconds * 1000);
  });
};
const resendButton = (name: string) => screen.getByRole('button', { name });

/** Nhập một mã sai: đưa ô về 5 chữ số trước để onComplete kích hoạt lại, rồi chờ xong lượt xác thực. */
async function wrongAttempt(code: string, call: number) {
  await waitFor(() => expect(input().props.editable).toBe(true));
  await type(code.slice(0, 5));
  await type(code);
  await waitFor(() => expect(verifyOtp).toHaveBeenCalledTimes(call));
}

describe('UC01 · 02 Nhập mã xác thực', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-12-08T08:00:00'));
    mockSearchParams = { email: 'lan@example.com' };
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('hiển thị tiêu đề, câu hướng dẫn, đồng hồ và nút gửi lại tắt', async () => {
    await setup();
    expect(screen.getByText('Xác thực email')).toBeTruthy();
    expect(screen.getByText('Nhập mã 6 chữ số đã gửi tới lan@example.com. Mã tự gửi khi nhập đủ.')).toBeTruthy();
    expect(screen.getByText('Mã hết hạn sau 05:00')).toBeTruthy();
    expect(resendButton('Gửi lại mã (sau 60 giây)')).toBeDisabled();
  });

  it('đồng hồ đếm theo thời gian; sau 60 giây nút gửi lại bật', async () => {
    await setup();
    await advance(15);
    expect(screen.getByText('Mã hết hạn sau 04:45')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Gửi lại mã (sau 45 giây)' })).toBeDisabled();
    await advance(45);
    expect(screen.getByRole('button', { name: 'Gửi lại mã' })).toBeEnabled();
  });

  it('nhập đủ 6 số tự gọi verifyOtp đúng một lần', async () => {
    verifyOtp.mockResolvedValue(undefined);
    await setup();
    await type('482917');
    await waitFor(() => expect(verifyOtp).toHaveBeenCalledTimes(1));
    expect(verifyOtp).toHaveBeenCalledWith('lan@example.com', '482917', expect.any(String), expect.stringMatching(/^(android|ios)$/));
  });

  it('E02: mã sai hiện lỗi và viền đỏ; sửa nội dung thì lỗi biến mất', async () => {
    verifyOtp.mockRejectedValue({ kind: 'invalid' });
    await setup();
    await type('111111');
    expect(await screen.findByText(WRONG)).toBeTruthy();
    expect(screen.getByTestId('otp-cell-0')).toHaveStyle({ borderColor: '#E5484D' });
    await type('11111');
    expect(screen.queryByText(WRONG)).toBeNull();
  });

  it('E03: sai đủ 5 lần hiện banner, câu hết hạn, nút Gửi lại mã và khóa ô nhập', async () => {
    verifyOtp.mockRejectedValue({ kind: 'invalid' });
    await setup();
    const codes = ['111111', '222222', '333333', '444444', '555555'];
    for (const [i, code] of codes.entries()) {
      await wrongAttempt(code, i + 1);
    }
    expect(await screen.findByText(WRONG)).toBeTruthy();
    expect(screen.getByText(EXPIRED)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Gửi lại mã' })).toBeTruthy();
    expect(input().props.editable).toBe(false);
    expect(verifyOtp).toHaveBeenCalledTimes(5);
  });

  it('E03: hết 5 phút thì hiện câu hết hạn và nút Gửi lại mã', async () => {
    await setup();
    await advance(300);
    expect(screen.getByText(EXPIRED)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Gửi lại mã' })).toBeTruthy();
    expect(screen.queryByText(/Mã hết hạn sau/)).toBeNull();
  });

  it('gửi lại thành công từ E03 đưa màn hình về trạng thái bình thường', async () => {
    resendOtp.mockResolvedValue(undefined);
    await setup();
    await advance(300);
    await act(async () => {
      fireEvent.press(resendButton('Gửi lại mã'));
    });
    expect(resendOtp).toHaveBeenCalledWith('lan@example.com', 'register');
    expect(await screen.findByText('Mã hết hạn sau 05:00')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Gửi lại mã (sau 60 giây)' })).toBeDisabled();
    expect(screen.queryByText(EXPIRED)).toBeNull();
  });

  it('mất kết nối khi xác thực hiện thông báo mạng, không hiện lỗi mã sai', async () => {
    verifyResetOtp.mockResolvedValue('tok-reset');
    verifyOtp.mockRejectedValue({ kind: 'offline' });
    await setup();
    await type('482917');
    expect(
      await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.'),
    ).toBeTruthy();
    expect(screen.queryByText(WRONG)).toBeNull();
  });

  it('gửi lại bị chặn khi còn thời gian chờ hiện banner số giây', async () => {
    resendOtp.mockRejectedValue({ kind: 'rateLimited', wait: 40 });
    await setup();
    await advance(300);
    await act(async () => {
      fireEvent.press(resendButton('Gửi lại mã'));
    });
    expect(await screen.findByText('Vui lòng chờ 40 giây trước khi yêu cầu gửi lại mã.')).toBeTruthy();
    expect(screen.getByText(EXPIRED)).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('khi purpose: reset_password, nhập đủ 6 số sẽ gọi verifyResetOtp và router.replace tới /reset-password', async () => {
    mockSearchParams = { email: 'lan@example.com', purpose: 'reset_password' };
    verifyResetOtp.mockResolvedValue('tok-reset');
    await setup();
    await type('482917');
    await waitFor(() => expect(verifyResetOtp).toHaveBeenCalledTimes(1));
    expect(verifyResetOtp).toHaveBeenCalledWith('lan@example.com', '482917');
    expect(mockRouterReplace).toHaveBeenCalledWith({
      pathname: '/reset-password',
      params: { email: 'lan@example.com', resetToken: 'tok-reset' },
    });
  });
});
