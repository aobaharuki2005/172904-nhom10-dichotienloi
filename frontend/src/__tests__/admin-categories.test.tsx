import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AdminCategories from '@/app/admin/categories';
import AdminCategoryForm from '@/app/admin/category';
import * as admin from '@/features/admin/admin';
import { ApiError } from '@/api';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({ id: 'c-rau' })),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/admin/queries', () => ({ useAdminCategories: jest.fn() }));
jest.mock('@/features/admin/admin', () => ({
  ...jest.requireActual('@/features/admin/admin'),
  createAdminCategory: jest.fn(),
  updateAdminCategory: jest.fn(),
  deleteAdminCategory: jest.fn(),
}));

const { useAdminCategories } = jest.requireMock('@/features/admin/queries');
const { router, useLocalSearchParams } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const DATA = [{ id: 'c-rau', name: 'Rau củ', active: true }, { id: 'c-cu', name: 'Cũ', active: false }];

async function setup(node: React.ReactElement) {
  const qc = new QueryClient();
  const spy = jest.spyOn(qc, 'invalidateQueries');
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={qc}>{node}</QueryClientProvider></SafeAreaProvider>);
  return spy;
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.getState().hide();
  useLocalSearchParams.mockReturnValue({ id: 'c-rau' });
  useAdminCategories.mockReturnValue({ data: DATA, isLoading: false, isError: false, refetch: jest.fn() });
});

describe('UC23 · 02 danh sách loại mặt hàng', () => {
  it('hiện hàng thêm, loại kèm chip và điều hướng', async () => {
    await setup(<AdminCategories />);
    expect(screen.getByText('Đang dùng')).toBeTruthy();
    expect(screen.getByText('Ngừng sử dụng')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm loại mặt hàng' }));
    expect(router.push).toHaveBeenCalledWith('/admin/category');
    await fireEvent.press(screen.getByRole('button', { name: 'Rau củ' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/admin/category', params: { id: 'c-rau' } });
  });
});

describe('UC23 · 03 sửa/thêm loại mặt hàng', () => {
  it('sửa tên: điền sẵn, lưu bằng PUT giữ trạng thái, toast MSG10, quay lại', async () => {
    (admin.updateAdminCategory as jest.Mock).mockResolvedValue(undefined);
    const invalidate = await setup(<AdminCategoryForm />);
    expect(screen.getByDisplayValue('Rau củ')).toBeTruthy();
    expect(screen.getByText('Tên không trùng với loại khác (BR22)')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tên loại *'), 'Rau xanh');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(admin.updateAdminCategory).toHaveBeenCalledWith('c-rau', { name: 'Rau xanh', active: true }));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['admin', 'categories'] }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    expect(router.back).toHaveBeenCalled();
  });

  it('tên trống báo MSG01, tên trùng báo MSG02 dưới ô', async () => {
    useLocalSearchParams.mockReturnValue({});
    (admin.createAdminCategory as jest.Mock).mockRejectedValue(new ApiError({ kind: 'http', status: 409, code: 4003, message: 'x' }));
    await setup(<AdminCategoryForm />);
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Vui lòng nhập đầy đủ các trường bắt buộc.')).toBeTruthy();
    expect(admin.createAdminCategory).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Tên loại *'), 'Rau củ');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Tên loại không hợp lệ: đã tồn tại, vui lòng nhập tên khác.')).toBeTruthy();
  });

  it('Ngừng sử dụng gửi active false; loại đã ngừng có nút Dùng lại', async () => {
    (admin.updateAdminCategory as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminCategoryForm />);
    await fireEvent.press(screen.getByRole('button', { name: 'Ngừng sử dụng' }));
    await waitFor(() => expect(admin.updateAdminCategory).toHaveBeenCalledWith('c-rau', { name: 'Rau củ', active: false }));
  });

  it('xóa loại đang dùng: MSG22 rồi chuyển Ngừng sử dụng', async () => {
    (admin.deleteAdminCategory as jest.Mock).mockRejectedValue(new ApiError({ kind: 'http', status: 422, code: 4004, message: 'x' }));
    (admin.updateAdminCategory as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminCategoryForm />);
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa loại mặt hàng' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa' }));
    expect(await screen.findByText('Dữ liệu danh mục đang được sử dụng nên không thể xóa, chỉ có thể chuyển sang Ngừng sử dụng.')).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Ngừng sử dụng' }).at(-1)!);
    await waitFor(() => expect(admin.updateAdminCategory).toHaveBeenCalledWith('c-rau', { name: 'Rau củ', active: false }));
  });

  it('loại đã ngừng: nút Dùng lại gửi active true', async () => {
    useLocalSearchParams.mockReturnValue({ id: 'c-cu' });
    (admin.updateAdminCategory as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminCategoryForm />);
    await fireEvent.press(screen.getByRole('button', { name: 'Dùng lại' }));
    await waitFor(() => expect(admin.updateAdminCategory).toHaveBeenCalledWith('c-cu', { name: 'Cũ', active: true }));
  });
});
