import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AdminUserDetail from '@/app/admin/user';
import AdminUsers from '@/app/admin/users';
import * as admin from '@/features/admin/admin';
import { useSessionStore } from '@/api';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({ id: 'u-duc' })),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/admin/queries', () => ({ useAdminUsers: jest.fn() }));
jest.mock('@/features/admin/admin', () => ({ ...jest.requireActual('@/features/admin/admin'), patchAdminUser: jest.fn() }));

const { useAdminUsers } = jest.requireMock('@/features/admin/queries');
const { router } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const user = (id: string, fullName: string, extra: Record<string, unknown> = {}) => ({
  id, fullName, email: `${fullName.toLowerCase()}@example.com`, systemRole: 'user', status: 'active',
  lastLoginAt: '2025-12-08T09:40:00+07:00', lockReason: null, version: 2, ...extra,
});
const DATA = [user('u-hieu', 'Hiếu'), user('u-duc', 'Đức'), user('u-quan', 'Quân', { status: 'disabled', lockReason: 'Dữ liệu mẫu' })];

async function renderScreen(node: React.ReactElement) {
  const qc = new QueryClient();
  const spy = jest.spyOn(qc, 'invalidateQueries');
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={qc}>{node}</QueryClientProvider>
    </SafeAreaProvider>,
  );
  return spy;
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.getState().hide();
  useSessionStore.setState({ session: { userId: 'u-admin' } as never });
  useAdminUsers.mockReturnValue({ data: DATA, isLoading: false, isError: false, refetch: jest.fn() });
});

describe('UC24 · 01 Danh sách tài khoản', () => {
  it('hiện tab kèm số lượng, hàng tài khoản và dòng tổng', async () => {
    await renderScreen(<AdminUsers />);
    expect(screen.getByRole('button', { name: 'Tất cả (3)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hoạt động (2)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bị khóa (1)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Chờ xác thực (0)' })).toBeTruthy();
    expect(screen.getByText('Đức · đức@example.com')).toBeTruthy();
    expect(screen.getByText('Bị khóa')).toBeTruthy();
    expect(screen.getByText('Hiển thị 1–3 / 3 tài khoản')).toBeTruthy();
  });

  it('lọc theo tab Bị khóa', async () => {
    await renderScreen(<AdminUsers />);
    await fireEvent.press(screen.getByRole('button', { name: 'Bị khóa (1)' }));
    expect(screen.queryByText('Đức · đức@example.com')).toBeNull();
    expect(screen.getByText('Quân · quân@example.com')).toBeTruthy();
    expect(screen.getByText('Hiển thị 1–1 / 1 tài khoản')).toBeTruthy();
  });

  it('tab rỗng hiện MSG18', async () => {
    await renderScreen(<AdminUsers />);
    await fireEvent.press(screen.getByRole('button', { name: 'Chờ xác thực (0)' }));
    expect(screen.getByText('Không tìm thấy kết quả phù hợp.')).toBeTruthy();
  });

  it('gõ tìm kiếm gọi truy vấn với q đã trễ 300 ms', async () => {
    jest.useFakeTimers();
    await renderScreen(<AdminUsers />);
    await fireEvent.changeText(screen.getByLabelText('Tìm theo email, họ tên'), ' quan ');
    expect(useAdminUsers).not.toHaveBeenLastCalledWith('quan');
    await act(async () => { jest.advanceTimersByTime(350); });
    expect(useAdminUsers).toHaveBeenLastCalledWith('quan');
    jest.useRealTimers();
  });

  it('chạm một hàng mở chi tiết', async () => {
    await renderScreen(<AdminUsers />);
    await fireEvent.press(screen.getByRole('button', { name: 'Đức · đức@example.com' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/admin/user', params: { id: 'u-duc' } });
  });

  it('lỗi mạng hiện MSG33 và Thử lại', async () => {
    const refetch = jest.fn();
    useAdminUsers.mockReturnValue({ data: undefined, isLoading: false, isError: true, refetch });
    await renderScreen(<AdminUsers />);
    expect(screen.getByText(/Không thể kết nối tới máy chủ/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(refetch).toHaveBeenCalled();
  });
});

describe('UC24 · 02/03 Chi tiết, khóa, mở khóa, vai trò', () => {
  it('hiện thông tin, banner BR23 và hai nút của tài khoản đang hoạt động', async () => {
    await renderScreen(<AdminUserDetail />);
    expect(screen.getAllByText('Đức').length).toBeGreaterThan(0);
    expect(screen.getByText('Người dùng')).toBeTruthy();
    expect(screen.getByText('08/12/2025 09:40')).toBeTruthy();
    expect(screen.getByText('Không hiển thị dữ liệu nhóm và không gian của người dùng (BR23).')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Khóa tài khoản' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cấp quyền quản trị' })).toBeTruthy();
  });

  it('khóa: lý do trống báo MSG01, không gọi API; có lý do gọi PATCH với version', async () => {
    (admin.patchAdminUser as jest.Mock).mockResolvedValue({});
    const invalidate = await renderScreen(<AdminUserDetail />);
    await fireEvent.press(screen.getByRole('button', { name: 'Khóa tài khoản' }));
    expect(screen.getByText(/Bạn có chắc chắn muốn khóa tài khoản đức@example.com\?/)).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Khóa tài khoản' }).at(-1)!);
    expect(screen.getByText('Vui lòng nhập đầy đủ các trường bắt buộc.')).toBeTruthy();
    expect(admin.patchAdminUser).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText('Lý do khóa *'), ' Vi phạm điều khoản ');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Khóa tài khoản' }).at(-1)!);
    await waitFor(() => expect(admin.patchAdminUser).toHaveBeenCalledWith('u-duc', { status: 'disabled', lockReason: 'Vi phạm điều khoản' }, 2));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['admin', 'users'] }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('khóa gặp 409 hiện MSG35 trong sheet', async () => {
    const { ApiError } = jest.requireActual('@/api');
    (admin.patchAdminUser as jest.Mock).mockRejectedValue(new ApiError({ kind: 'http', status: 409, code: 4002, message: 'x' }));
    await renderScreen(<AdminUserDetail />);
    await fireEvent.press(screen.getByRole('button', { name: 'Khóa tài khoản' }));
    await fireEvent.changeText(screen.getByLabelText('Lý do khóa *'), 'Spam');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Khóa tài khoản' }).at(-1)!);
    expect(await screen.findByText(/Dữ liệu vừa được người khác thay đổi/)).toBeTruthy();
  });

  it('tài khoản bị khóa: có Mở khóa và hiện lý do khóa; Mở khóa gọi status active', async () => {
    useAdminUsers.mockReturnValue({ data: DATA, isLoading: false, isError: false, refetch: jest.fn() });
    const { useLocalSearchParams } = jest.requireMock('expo-router');
    useLocalSearchParams.mockReturnValue({ id: 'u-quan' });
    (admin.patchAdminUser as jest.Mock).mockResolvedValue({});
    await renderScreen(<AdminUserDetail />);
    expect(screen.getByText('Dữ liệu mẫu')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Khóa tài khoản' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Mở khóa' }));
    await waitFor(() => expect(admin.patchAdminUser).toHaveBeenCalledWith('u-quan', { status: 'active' }, 2));
    useLocalSearchParams.mockReturnValue({ id: 'u-duc' });
  });

  it('cấp quyền quản trị cần xác nhận rồi gửi systemRole admin', async () => {
    (admin.patchAdminUser as jest.Mock).mockResolvedValue({});
    await renderScreen(<AdminUserDetail />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cấp quyền quản trị' }));
    expect(screen.getByText('Cấp quyền quản trị?')).toBeTruthy();
    expect(admin.patchAdminUser).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Cấp quyền' }));
    await waitFor(() => expect(admin.patchAdminUser).toHaveBeenCalledWith('u-duc', { systemRole: 'admin' }, 2));
  });

  it('cấp quyền bị backend từ chối: hộp thoại đóng và banner lỗi hiện', async () => {
    const { ApiError } = jest.requireActual('@/api');
    (admin.patchAdminUser as jest.Mock).mockRejectedValue(new ApiError({ kind: 'http', status: 422, code: 4004, message: 'Không thể hạ quyền quản trị viên cuối cùng' }));
    await renderScreen(<AdminUserDetail />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cấp quyền quản trị' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cấp quyền' }));
    await waitFor(() => expect(screen.queryByText('Cấp quyền quản trị?')).toBeNull());
    expect(screen.getByText('Không thể hạ quyền quản trị viên cuối cùng')).toBeTruthy();
  });

  it('không tìm thấy tài khoản', async () => {
    const { useLocalSearchParams } = jest.requireMock('expo-router');
    useLocalSearchParams.mockReturnValue({ id: 'nope' });
    await renderScreen(<AdminUserDetail />);
    expect(screen.getByText('Không tìm thấy tài khoản.')).toBeTruthy();
    useLocalSearchParams.mockReturnValue({ id: 'u-duc' });
  });
});
