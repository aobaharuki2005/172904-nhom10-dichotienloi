import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AdminHome from '@/app/admin/index';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() } }));
jest.mock('@/features/home/queries', () => ({ useProfile: jest.fn(() => ({ data: { fullName: 'Quản trị viên' } })) }));
jest.mock('@/features/admin/queries', () => ({
  useAdminCategories: jest.fn(() => ({ data: [{ id: '1' }, { id: '2' }] })),
  useAdminUnits: jest.fn(() => ({ data: new Array(12).fill({}) })),
  useAdminConfigs: jest.fn(() => ({ data: { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 10 } })),
}));

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

async function setup() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}>
        <AdminHome />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => useToastStore.getState().hide());

describe('UC23 · 01 Trang Quản trị', () => {
  it('hiện tiêu đề, hai nhóm và số lượng lấy từ API', async () => {
    await setup();
    expect(screen.getByText('Khu vực quản trị')).toBeTruthy();
    expect(screen.getByText('Quản trị')).toBeTruthy();
    expect(screen.getByText('Danh mục dùng chung')).toBeTruthy();
    expect(screen.getByText('Hệ thống')).toBeTruthy();
    for (const name of ['Thực phẩm dùng chung', 'Loại mặt hàng', 'Đơn vị đo', 'Công thức mẫu', 'Tài khoản người dùng', 'Cấu hình hệ thống']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    expect(screen.getByText('2 loại')).toBeTruthy();
    expect(screen.getByText('12 đơn vị · Khối lượng, Thể tích, Số đếm')).toBeTruthy();
    expect(screen.getByText('10 tham số')).toBeTruthy();
  });

  it('menu avatar của quản trị viên không có Thống kê', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Tài khoản' }));
    expect(screen.getByRole('button', { name: 'Đổi mật khẩu' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Thống kê' })).toBeNull();
  });

  it('mỗi mục mở đúng màn đích', async () => {
    const { router } = jest.requireMock('expo-router');
    await setup();
    const routes: [string, string][] = [
      ['Thực phẩm dùng chung', '/admin/foods'],
      ['Loại mặt hàng', '/admin/categories'],
      ['Đơn vị đo', '/admin/units'],
      ['Công thức mẫu', '/admin/templates'],
      ['Nhật ký quản trị', '/admin/audit-logs'],
    ];
    for (const [name, route] of routes) {
      router.push.mockClear();
      await fireEvent.press(screen.getByRole('button', { name }));
      expect(router.push).toHaveBeenCalledWith(route);
    }
  });

  it('Cấu hình hệ thống mở màn UC25', async () => {
    const { router } = jest.requireMock('expo-router');
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Cấu hình hệ thống' }));
    expect(router.push).toHaveBeenCalledWith('/admin/configs');
  });

  it('Tài khoản người dùng mở màn UC24', async () => {
    const { router } = jest.requireMock('expo-router');
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Tài khoản người dùng' }));
    expect(router.push).toHaveBeenCalledWith('/admin/users');
  });
});
