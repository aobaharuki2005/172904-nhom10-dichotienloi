import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ChangePassword from '@/app/change-password';
import * as auth from '@/features/auth/password';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('@/features/auth/password', () => ({
  ...jest.requireActual('@/features/auth/password'),
  changePassword: jest.fn(),
}));

const changePassword = auth.changePassword as jest.Mock;
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

async function setup() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ChangePassword />
    </SafeAreaProvider>,
  );
}

const type = async (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
const submit = async () => fireEvent.press(screen.getByRole('button', { name: 'Đổi mật khẩu' }));

describe('UC03 · B1 Đổi mật khẩu', () => {
  beforeEach(() => jest.clearAllMocks());

  it('hiển thị tiêu đề Đổi mật khẩu, 3 ô nhập, gợi ý BR01, nút tắt khi chưa nhập đủ 3 ô', async () => {
    await setup();
    expect(screen.getAllByText('Đổi mật khẩu').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Mật khẩu hiện tại *')).toBeTruthy();
    expect(screen.getByLabelText('Mật khẩu mới *')).toBeTruthy();
    expect(screen.getByLabelText('Xác nhận mật khẩu mới *')).toBeTruthy();
    expect(screen.getByText('8–32 ký tự, có chữ hoa, chữ thường và chữ số; khác mật khẩu hiện tại')).toBeTruthy();

    const btn = screen.getByRole('button', { name: 'Đổi mật khẩu' });
    expect(btn).toBeDisabled();

    await type('Mật khẩu hiện tại *', 'OldPass123');
    expect(btn).toBeDisabled();

    await type('Mật khẩu mới *', 'NewPass123');
    expect(btn).toBeDisabled();

    await type('Xác nhận mật khẩu mới *', 'NewPass123');
    expect(btn).toBeEnabled();
  });

  it('B2b: mật khẩu mới trùng mật khẩu hiện tại hoặc không khớp xác nhận -> hiện lỗi tương ứng, không gọi changePassword', async () => {
    await setup();
    await type('Mật khẩu hiện tại *', 'MatKhau123');
    await type('Mật khẩu mới *', 'MatKhau123');
    await type('Xác nhận mật khẩu mới *', 'MatKhau123');
    await submit();

    expect(screen.getByText('Mật khẩu mới không hợp lệ: phải khác mật khẩu hiện tại.')).toBeTruthy();
    expect(changePassword).not.toHaveBeenCalled();

    // Sửa mật khẩu mới nhưng khác xác nhận
    await type('Mật khẩu mới *', 'NewPass123');
    await type('Xác nhận mật khẩu mới *', 'OtherPass123');
    await submit();

    expect(screen.getByText('Mật khẩu xác nhận không khớp.')).toBeTruthy();
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('Thành công: gọi changePassword, ở lại màn hình, xóa trắng 3 ô và hiện banner Đã lưu thay đổi.', async () => {
    changePassword.mockResolvedValue(undefined);
    await setup();
    await type('Mật khẩu hiện tại *', 'MatKhau123');
    await type('Mật khẩu mới *', 'MatKhauMoi2');
    await type('Xác nhận mật khẩu mới *', 'MatKhauMoi2');
    await submit();

    expect(changePassword).toHaveBeenCalledWith('MatKhau123', 'MatKhauMoi2');
    expect(screen.getByText('Đã lưu thay đổi.')).toBeTruthy();
    expect(screen.getByLabelText('Mật khẩu hiện tại *').props.value).toBe('');
    expect(screen.getByLabelText('Mật khẩu mới *').props.value).toBe('');
    expect(screen.getByLabelText('Xác nhận mật khẩu mới *').props.value).toBe('');
  });

  it('B2a: API trả invalidInput với mật khẩu hiện tại -> hiện lỗi ngay dưới ô Mật khẩu hiện tại', async () => {
    changePassword.mockRejectedValue({ kind: 'invalidInput', message: 'Mật khẩu hiện tại không đúng' });
    await setup();
    await type('Mật khẩu hiện tại *', 'SaiPass');
    await type('Mật khẩu mới *', 'MatKhauMoi2');
    await type('Xác nhận mật khẩu mới *', 'MatKhauMoi2');
    await submit();

    expect(await screen.findByText('Mật khẩu hiện tại không đúng')).toBeTruthy();
    expect(screen.queryByText('Đã lưu thay đổi.')).toBeNull();
  });
});
