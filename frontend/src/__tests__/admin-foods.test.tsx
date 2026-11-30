import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AdminFoods from '@/app/admin/foods';
import AdminFoodForm from '@/app/admin/food';
import * as admin from '@/features/admin/admin';
import { filterFoods, foodBody, foodChip, foodSubtitle, foodTabCounts, mergeTargets, validateFood } from '@/features/admin/foods';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({ id: 'f-ca' })),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/admin/queries', () => ({ useAdminFoods: jest.fn(), useAdminCategories: jest.fn(), useAdminUnits: jest.fn() }));
jest.mock('@/features/admin/admin', () => ({
  ...jest.requireActual('@/features/admin/admin'),
  createAdminFood: jest.fn(),
  updateAdminFood: jest.fn(),
  deleteAdminFood: jest.fn(),
  reviewAdminFood: jest.fn(),
}));

const q = jest.requireMock('@/features/admin/queries');
const { router, useLocalSearchParams } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const food = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  id, name, category_id: 'cat-rau', default_unit_id: 'u-kg', default_location: 'crisper', scope: 'global', owner_space_id: null, status: 'active', merged_into: null, version: 2, ...extra,
});
const FOODS = [
  food('f-ca', 'Cà chua'),
  food('f-bap', 'Bắp cải', { status: 'inactive' }),
  food('f-moi', 'Rau má', { scope: 'space', owner_space_id: 's1', status: 'pending_review' }),
];
const CATS = [{ id: 'cat-rau', name: 'Rau củ', active: true }, { id: 'cat-cu', name: 'Cũ', active: false }];
const UNITS = [{ id: 'u-kg', name: 'kg', active: true }, { id: 'u-g', name: 'g', active: true }];

async function setup(node: React.ReactElement) {
  const qc = new QueryClient();
  const spy = jest.spyOn(qc, 'invalidateQueries');
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={qc}>{node}</QueryClientProvider></SafeAreaProvider>);
  return spy;
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.getState().hide();
  useLocalSearchParams.mockReturnValue({ id: 'f-ca' });
  q.useAdminFoods.mockReturnValue({ data: FOODS, isLoading: false, isError: false, refetch: jest.fn() });
  q.useAdminCategories.mockReturnValue({ data: CATS });
  q.useAdminUnits.mockReturnValue({ data: UNITS });
});

describe('UC23 · logic thực phẩm', () => {
  it('đếm tab, lọc và sắp chờ duyệt lên đầu', () => {
    expect(foodTabCounts(FOODS as never)).toEqual({ all: 3, pending: 1, inactive: 1 });
    expect(filterFoods(FOODS as never, 'all', '').map((f) => f.name)).toEqual(['Rau má', 'Bắp cải', 'Cà chua']);
    expect(filterFoods(FOODS as never, 'inactive', '').map((f) => f.name)).toEqual(['Bắp cải']);
    expect(filterFoods(FOODS as never, 'all', 'CÀ').map((f) => f.name)).toEqual(['Cà chua']);
  });
  it('chip, dòng phụ', () => {
    expect(foodChip('pending_review')).toEqual({ label: 'Chờ duyệt', tone: 'amber' });
    expect(foodChip('inactive').label).toBe('Ngừng sử dụng');
    expect(foodSubtitle(FOODS[0] as never, CATS as never, UNITS as never)).toBe('Rau củ · Ngăn rau củ · kg');
    expect(foodSubtitle(FOODS[2] as never, CATS as never, UNITS as never)).toContain('Riêng của nhóm');
  });
  it('kiểm tra biểu mẫu và thân yêu cầu', () => {
    const base = { name: 'Nấm', categoryId: 'c', unitId: 'u', location: 'chill' as const, shelfDays: '' };
    expect(validateFood({ ...base, name: ' ', categoryId: '', unitId: '' })).toEqual({
      name: 'Vui lòng nhập đầy đủ các trường bắt buộc.', categoryId: 'Vui lòng nhập đầy đủ các trường bắt buộc.', unitId: 'Vui lòng nhập đầy đủ các trường bắt buộc.',
    });
    expect(validateFood({ ...base, shelfDays: '0' }).shelfDays).toBe('Hạn dùng gợi ý không hợp lệ: số ngày từ 1 đến 3650.');
    expect(validateFood({ ...base, shelfDays: '3650' })).toEqual({});
    expect(foodBody(base)).toEqual({ name: 'Nấm', categoryId: 'c', defaultUnitId: 'u', defaultLocation: 'chill' });
    expect(foodBody({ ...base, shelfDays: '5' }, 'inactive')).toEqual({ name: 'Nấm', categoryId: 'c', defaultUnitId: 'u', defaultLocation: 'chill', status: 'inactive', shelfLives: { chill: 5 } });
  });
  it('đích gộp chỉ gồm thực phẩm dùng chung đang dùng', () => {
    expect(mergeTargets(FOODS as never, 'f-moi', '').map((f) => f.name)).toEqual(['Cà chua']);
  });
});

describe('UC23 · màn thực phẩm', () => {
  it('danh sách: tab kèm số lượng, hàng chờ duyệt đầu tiên, tìm theo tên', async () => {
    await setup(<AdminFoods />);
    expect(screen.getByRole('button', { name: 'Tất cả (3)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Chờ duyệt (1)' })).toBeTruthy();
    expect(screen.getByText('Chờ duyệt')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tìm theo tên thực phẩm'), 'bắp');
    expect(screen.queryByText('Cà chua')).toBeNull();
    expect(screen.getByText('Bắp cải')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tìm theo tên thực phẩm'), 'zzz');
    expect(screen.getByText('Không tìm thấy kết quả phù hợp.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm thực phẩm' }));
    expect(router.push).toHaveBeenCalledWith('/admin/food');
  });

  it('sửa: điền sẵn, lưu PUT kèm version và giữ trạng thái', async () => {
    (admin.updateAdminFood as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminFoodForm />);
    expect(screen.getByDisplayValue('Cà chua')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tên thực phẩm *'), 'Cà chua bi');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(admin.updateAdminFood).toHaveBeenCalledWith('f-ca', { name: 'Cà chua bi', categoryId: 'cat-rau', defaultUnitId: 'u-kg', defaultLocation: 'crisper', status: 'active' }, 2));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('thêm mới: thiếu loại và đơn vị báo MSG01; đủ thì POST kèm hạn gợi ý', async () => {
    useLocalSearchParams.mockReturnValue({});
    (admin.createAdminFood as jest.Mock).mockResolvedValue('new');
    await setup(<AdminFoodForm />);
    await fireEvent.changeText(screen.getByLabelText('Tên thực phẩm *'), 'Nấm');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getAllByText('Vui lòng nhập đầy đủ các trường bắt buộc.').length).toBe(2);
    expect(admin.createAdminFood).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Loại mặt hàng *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Rau củ' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Đơn vị mặc định *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'g' }));
    await fireEvent.changeText(screen.getByLabelText('Hạn dùng gợi ý (ngày)'), '4');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(admin.createAdminFood).toHaveBeenCalledWith({ name: 'Nấm', categoryId: 'cat-rau', defaultUnitId: 'u-g', defaultLocation: 'pantry_shelf', shelfLives: { pantry_shelf: 4 } }));
  });

  it('Ngừng sử dụng gửi status inactive; xóa gọi DELETE', async () => {
    (admin.updateAdminFood as jest.Mock).mockResolvedValue(undefined);
    (admin.deleteAdminFood as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminFoodForm />);
    await fireEvent.press(screen.getByRole('button', { name: 'Ngừng sử dụng' }));
    await waitFor(() => expect(admin.updateAdminFood).toHaveBeenCalledWith('f-ca', expect.objectContaining({ status: 'inactive' }), 2));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa thực phẩm' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(admin.deleteAdminFood).toHaveBeenCalledWith('f-ca'));
  });

  it('chờ duyệt: Duyệt gọi approve; Gộp chọn đích gọi merge', async () => {
    useLocalSearchParams.mockReturnValue({ id: 'f-moi' });
    (admin.reviewAdminFood as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminFoodForm />);
    expect(screen.getByText(/đang chờ duyệt/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Lưu' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Duyệt thành thực phẩm dùng chung' }));
    await waitFor(() => expect(admin.reviewAdminFood).toHaveBeenCalledWith('f-moi', 'approve'));
    await fireEvent.press(screen.getByRole('button', { name: 'Gộp vào thực phẩm có sẵn' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Gộp vào Cà chua' }));
    await waitFor(() => expect(admin.reviewAdminFood).toHaveBeenCalledWith('f-moi', 'merge', 'f-ca'));
  });
});
