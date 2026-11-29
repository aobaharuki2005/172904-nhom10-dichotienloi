import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ProfileScreen, { validateName } from '@/app/profile';
import * as account from '@/features/account/account';
import * as media from '@/features/account/media';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), replace: jest.fn() } }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('@/features/home/queries', () => ({ useProfile: jest.fn() }));
jest.mock('@/features/account/account', () => ({
  ...jest.requireActual('@/features/account/account'),
  updateProfile: jest.fn(),
  deleteAccount: jest.fn(),
}));
jest.mock('@/features/account/media', () => ({
  ...jest.requireActual('@/features/account/media'),
  getMediaUrl: jest.fn(),
  uploadAvatar: jest.fn(),
}));

const { useProfile } = jest.requireMock('@/features/home/queries');
const { router } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const profile = { id: 'u1', email: 'manh@example.com', fullName: 'Mạnh', locale: 'vi', avatarObjectId: null, lastSpaceId: null, version: 1 };

async function setup() {
  useProfile.mockReturnValue({ data: profile });
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><ProfileScreen /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe('UC04-A Hồ sơ cá nhân', () => {
  it('validateName theo MSG02', () => {
    expect(validateName('A')).toBe('Họ và tên không hợp lệ: 2–50 ký tự.');
    expect(validateName('x'.repeat(51))).not.toBeNull();
    expect(validateName(' Lan ')).toBeNull();
  });

  it('hiển thị hồ sơ, email chỉ đọc và nút Lưu tắt khi chưa đổi', async () => {
    await setup();
    expect(screen.getByDisplayValue('Mạnh')).toBeTruthy();
    expect(screen.getByDisplayValue('manh@example.com').props.editable).toBe(false);
    expect(screen.getByRole('button', { name: 'Lưu' }).props.accessibilityState.disabled).toBe(true);
  });

  it('lưu họ tên mới với If-Match là version và hiện MSG10', async () => {
    (account.updateProfile as jest.Mock).mockResolvedValue(2);
    await setup();
    await fireEvent.changeText(screen.getByDisplayValue('Mạnh'), 'Mạnh Trần');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(account.updateProfile).toHaveBeenCalledWith({ fullName: 'Mạnh Trần' }, 1));
    expect(await screen.findByText('Đã lưu thay đổi.')).toBeTruthy();
  });

  it('họ tên quá ngắn hiện lỗi dưới trường và không gọi API', async () => {
    await setup();
    await fireEvent.changeText(screen.getByDisplayValue('Mạnh'), 'M');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Họ và tên không hợp lệ: 2–50 ký tự.')).toBeTruthy();
    expect(account.updateProfile).not.toHaveBeenCalled();
  });

  it('lưu thất bại hiện thông báo lỗi', async () => {
    (account.updateProfile as jest.Mock).mockRejectedValue(new Error('x'));
    await setup();
    await fireEvent.changeText(screen.getByDisplayValue('Mạnh'), 'Mạnh Trần');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Không thể lưu thay đổi. Vui lòng thử lại.')).toBeTruthy();
  });

  it('đổi ngôn ngữ sang English gửi locale en', async () => {
    (account.updateProfile as jest.Mock).mockResolvedValue(2);
    await setup();
    await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(account.updateProfile).toHaveBeenCalledWith({ locale: 'en' }, 1));
  });
});

describe('UC04-C Xóa tài khoản', () => {
  async function openSheet() {
    await setup();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Xóa tài khoản' })[0]);
    expect(screen.getByText(/Bạn có chắc chắn muốn xóa tài khoản manh@example.com\?/)).toBeTruthy();
  }

  it('nút xác nhận tắt tới khi nhập mật khẩu, rồi xóa và về màn chào', async () => {
    (account.deleteAccount as jest.Mock).mockResolvedValue(undefined);
    await openSheet();
    const confirm = () => screen.getAllByRole('button', { name: 'Xóa tài khoản' }).at(-1)!;
    expect(confirm().props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByLabelText('Nhập mật khẩu để xác nhận *'), 'MatKhau123');
    await fireEvent.press(confirm());
    await waitFor(() => expect(account.deleteAccount).toHaveBeenCalledWith('MatKhau123'));
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('trưởng nhóm còn thành viên bị chặn bằng MSG24', async () => {
    const { ApiError } = jest.requireActual('@/api');
    (account.deleteAccount as jest.Mock).mockRejectedValue(new ApiError({ kind: 'http', status: 422, code: 4004, message: 'x' }));
    await openSheet();
    await fireEvent.changeText(screen.getByLabelText('Nhập mật khẩu để xác nhận *'), 'MatKhau123');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Xóa tài khoản' }).at(-1)!);
    expect(await screen.findByText(account.ACCOUNT_MSG.deleteBlocked)).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('ảnh đại diện', () => {
  it('validateAvatar từ chối định dạng và dung lượng sai', () => {
    expect(media.validateAvatar({ uri: 'a', mimeType: 'image/gif', fileSize: 10 })).toBe(media.AVATAR_ERROR);
    expect(media.validateAvatar({ uri: 'a', mimeType: 'image/png', fileSize: 6 * 1024 * 1024 })).toBe(media.AVATAR_ERROR);
    expect(media.validateAvatar({ uri: 'a', mimeType: 'image/jpeg', fileSize: 1000 })).toBeNull();
  });
});
