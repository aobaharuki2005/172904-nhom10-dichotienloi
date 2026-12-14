import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AdminConfigs from '@/app/admin/configs';
import * as admin from '@/features/admin/admin';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useFocusEffect: jest.fn() }));
jest.mock('@/features/admin/queries', () => ({ useAdminConfigs: jest.fn() }));
jest.mock('@/features/admin/admin', () => ({ ...jest.requireActual('@/features/admin/admin'), putAdminConfigs: jest.fn() }));

const { useAdminConfigs } = jest.requireMock('@/features/admin/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const DATA = {
  'group.maxMembers': 10, 'invite.ttlHours': 48, 'mealplan.horizonDays': 28, 'otp.ttlMinutes': 5, 'reminder.defaultDays': 3,
  'reminder.maxLotsPerNotice': 5, 'reminder.runAt': '08:00', 'suggest.maxResults': 10, 'suggest.theta': 0.6,
  'suggest.weights': { r: 0.6, e: 0.3, f: 0.1 },
};

async function setup() {
  const qc = new QueryClient();
  const spy = jest.spyOn(qc, 'invalidateQueries');
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={qc}><AdminConfigs /></QueryClientProvider>
    </SafeAreaProvider>,
  );
  return spy;
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.getState().hide();
  useAdminConfigs.mockReturnValue({ data: DATA, isLoading: false, isError: false, refetch: jest.fn() });
});

describe('UC25 · 01 danh sách tham số', () => {
  it('hiện 10 tham số với giá trị và miền hợp lệ', async () => {
    await setup();
    expect(screen.getByText('Ngưỡng nhắc mặc định N')).toBeTruthy();
    expect(screen.getByText('1–7 ngày · UC04, UC14')).toBeTruthy();
    expect(screen.getByText('3 ngày')).toBeTruthy();
    expect(screen.getByText('0,6; 0,3; 0,1')).toBeTruthy();
    expect(screen.getByText('48 giờ')).toBeTruthy();
    expect(screen.getByText('Mỗi trọng số 0–1, tổng bằng 1 · UC18')).toBeTruthy();
  });

  it('lỗi mạng hiện MSG33 và Thử lại', async () => {
    const refetch = jest.fn();
    useAdminConfigs.mockReturnValue({ data: undefined, isLoading: false, isError: true, refetch });
    await setup();
    expect(screen.getByText(/Không thể kết nối tới máy chủ/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(refetch).toHaveBeenCalled();
  });
});

describe('UC25 · 02/03 sửa tham số', () => {
  it('mở sheet, hiện giá trị hiện tại; chưa đổi thì Xác nhận bị tắt', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Số thành viên tối đa mỗi nhóm' }));
    expect(screen.getByText('Miền hợp lệ 2–30 · UC06')).toBeTruthy();
    expect(screen.getByText('Giá trị hiện tại: 10')).toBeTruthy();
    expect(screen.getByText('Chưa có thay đổi.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xác nhận' })).toBeDisabled();
  });

  it('đổi 10 → 12: hiện tóm tắt, lưu bằng D09, toast MSG10 và làm mới danh sách', async () => {
    (admin.putAdminConfigs as jest.Mock).mockResolvedValue(1);
    const invalidate = await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Số thành viên tối đa mỗi nhóm' }));
    await fireEvent.changeText(screen.getByLabelText('Giá trị mới *'), '12');
    expect(screen.getByText('Thay đổi: 10 → 12. Có hiệu lực cho lần xử lý kế tiếp.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(admin.putAdminConfigs).toHaveBeenCalledWith({ 'group.maxMembers': 12 }));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['admin', 'configs'] }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    expect(screen.queryByText('Giá trị hiện tại: 10')).toBeNull();
  });

  it('ngoài miền: MSG27 dưới ô và không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Số thành viên tối đa mỗi nhóm' }));
    await fireEvent.changeText(screen.getByLabelText('Giá trị mới *'), '31');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(screen.getByText('Giá trị của Số thành viên tối đa mỗi nhóm phải nằm trong khoảng 2–30.')).toBeTruthy();
    expect(admin.putAdminConfigs).not.toHaveBeenCalled();
  });

  it('trọng số có ba ô; tổng khác 1 báo MSG27, tổng bằng 1 gửi object r/e/f', async () => {
    (admin.putAdminConfigs as jest.Mock).mockResolvedValue(1);
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trọng số R, E, F' }));
    await fireEvent.changeText(screen.getByLabelText('Trọng số R *'), '0,9');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(screen.getByText(/phải nằm trong khoảng 0–1 và có tổng bằng 1/)).toBeTruthy();
    expect(admin.putAdminConfigs).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText('Trọng số R *'), '0,5');
    await fireEvent.changeText(screen.getByLabelText('Trọng số E *'), '0,3');
    await fireEvent.changeText(screen.getByLabelText('Trọng số F *'), '0,2');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(admin.putAdminConfigs).toHaveBeenCalledWith({ 'suggest.weights': { r: 0.5, e: 0.3, f: 0.2 } }));
  });

  it('máy chủ trả 400 thì hiện MSG27 trong sheet, mất mạng hiện MSG33', async () => {
    const { ApiError } = jest.requireActual('@/api');
    (admin.putAdminConfigs as jest.Mock)
      .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 400, code: 2002, message: 'Tham số ngoài miền cho phép' }))
      .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thời hạn mã OTP' }));
    await fireEvent.changeText(screen.getByLabelText('Giá trị mới *'), '6');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(await screen.findByText('Giá trị của Thời hạn mã OTP phải nằm trong khoảng 2–15 phút.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(await screen.findByText(/Không thể kết nối tới máy chủ/)).toBeTruthy();
  });

  it('Hủy đóng sheet không lưu', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thời hạn mã mời' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByText('Miền hợp lệ 1–168 giờ · UC06')).toBeNull();
    expect(admin.putAdminConfigs).not.toHaveBeenCalled();
  });
});

it('mở nhật ký quản trị từ màn cấu hình', async () => {
  const { router } = jest.requireMock('expo-router');
  router.push = jest.fn();
  await setup();
  await fireEvent.press(screen.getByRole('button', { name: 'Nhật ký quản trị' }));
  expect(router.push).toHaveBeenCalledWith('/admin/audit-logs');
});
