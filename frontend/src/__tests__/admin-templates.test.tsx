import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AdminTemplates from '@/app/admin/templates';
import AdminTemplateForm from '@/app/admin/template';
import * as admin from '@/features/admin/admin';
import { templateBody, templateChip, templateCounts, templateFoodOptions, templateSubtitle, unitOptionsFor } from '@/features/admin/templates';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({ id: 't1' })),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/admin/queries', () => ({ useAdminTemplates: jest.fn(), useAdminFoods: jest.fn(), useAdminUnits: jest.fn() }));
jest.mock('@/features/admin/admin', () => ({
  ...jest.requireActual('@/features/admin/admin'),
  createAdminTemplate: jest.fn(),
  updateAdminTemplate: jest.fn(),
  deleteAdminTemplate: jest.fn(),
}));

const q = jest.requireMock('@/features/admin/queries');
const { router, useLocalSearchParams } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const FOODS = [
  { id: 'f-ca', name: 'Cà chua', scope: 'global', status: 'active', default_unit_id: 'u-g', category_id: 'c', default_location: 'chill', version: 1 },
  { id: 'f-rieng', name: 'Rau riêng', scope: 'space', status: 'pending_review', default_unit_id: 'u-g', category_id: 'c', default_location: 'chill', version: 1 },
];
const UNITS = [
  { id: 'u-g', name: 'g', dimension: 'mass', factor_to_base: 1, is_base: true, active: true },
  { id: 'u-kg', name: 'kg', dimension: 'mass', factor_to_base: 1000, is_base: false, active: true },
  { id: 'u-ml', name: 'ml', dimension: 'volume', factor_to_base: 1, is_base: true, active: true },
];
const TEMPLATES = [
  { id: 't1', name: 'Canh chua', servings: 2, cookMinutes: 30, mealSlot: 'lunch', steps: ['Nấu'], notes: '', status: 'draft', version: 3, ingredients: [{ foodId: 'f-ca', unitId: 'u-g', quantity: 300, optional: false }] },
  { id: 't2', name: 'Trứng xào', servings: 2, cookMinutes: 0, mealSlot: '', steps: [], notes: '', status: 'published', version: 1, ingredients: [] },
];

async function setup(node: React.ReactElement) {
  const qc = new QueryClient();
  const spy = jest.spyOn(qc, 'invalidateQueries');
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={qc}>{node}</QueryClientProvider></SafeAreaProvider>);
  return spy;
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.getState().hide();
  useLocalSearchParams.mockReturnValue({ id: 't1' });
  q.useAdminTemplates.mockReturnValue({ data: TEMPLATES, isLoading: false, isError: false, refetch: jest.fn() });
  q.useAdminFoods.mockReturnValue({ data: FOODS, isLoading: false, isError: false });
  q.useAdminUnits.mockReturnValue({ data: UNITS });
});

describe('UC23-C · logic công thức mẫu', () => {
  it('chip, dòng phụ, đếm trạng thái', () => {
    expect(templateChip('published')).toEqual({ label: 'Công bố', tone: 'green' });
    expect(templateChip('draft').label).toBe('Nháp');
    expect(templateChip('hidden').label).toBe('Đã ẩn');
    expect(templateSubtitle(TEMPLATES[0] as never)).toBe('2 khẩu phần · 30 phút · 1 nguyên liệu');
    expect(templateSubtitle(TEMPLATES[1] as never)).toBe('2 khẩu phần · 0 nguyên liệu');
    expect(templateCounts(TEMPLATES as never)).toEqual({ published: 1, draft: 1, hidden: 0 });
  });
  it('nguyên liệu chỉ là thực phẩm dùng chung đang dùng; đơn vị cùng nhóm đại lượng', () => {
    expect(templateFoodOptions(FOODS as never, '').map((f) => f.name)).toEqual(['Cà chua']);
    expect(unitOptionsFor(UNITS as never, 'u-g').map((u) => u.name)).toEqual(['g', 'kg']);
    expect(unitOptionsFor(UNITS as never, null)).toEqual([]);
  });
  it('thân yêu cầu gồm trạng thái', () => {
    const body = templateBody({ name: ' Canh ', servings: 2, cookMinutes: '', mealSlot: '', steps: [' a ', ''], notes: '', ingredients: [{ key: 'n1', foodId: 'f-ca', name: 'Cà chua', unitId: 'u-g', quantity: '300', optional: false }] }, 'published');
    expect(body).toEqual({ name: 'Canh', servings: 2, mealSlot: '', cookMinutes: 0, steps: ['a'], notes: '', ingredients: [{ foodId: 'f-ca', unitId: 'u-g', quantity: '300.00', optional: false }], status: 'published' });
  });
});

describe('UC23-C · màn công thức mẫu', () => {
  it('danh sách: tóm tắt trạng thái, chip, điều hướng', async () => {
    await setup(<AdminTemplates />);
    expect(screen.getByText('2 công thức · 1 công bố, 1 nháp')).toBeTruthy();
    expect(screen.getByText('Công bố')).toBeTruthy();
    expect(screen.getByText('Nháp')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm công thức mẫu' }));
    expect(router.push).toHaveBeenCalledWith('/admin/template');
    await fireEvent.press(screen.getByRole('button', { name: 'Canh chua' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/admin/template', params: { id: 't1' } });
  });

  it('danh sách trống', async () => {
    q.useAdminTemplates.mockReturnValue({ data: [], isLoading: false, isError: false, refetch: jest.fn() });
    await setup(<AdminTemplates />);
    expect(screen.getByText('Chưa có công thức mẫu nào.')).toBeTruthy();
  });

  it('sửa: điền sẵn nguyên liệu, đổi trạng thái sang Công bố rồi lưu kèm version', async () => {
    (admin.updateAdminTemplate as jest.Mock).mockResolvedValue({});
    const invalidate = await setup(<AdminTemplateForm />);
    expect(screen.getByDisplayValue('Canh chua')).toBeTruthy();
    expect(screen.getByText('Cà chua')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Công bố' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(admin.updateAdminTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ name: 'Canh chua', status: 'published', servings: 2 }), 3));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['admin', 'templates'] }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('thêm mới: thiếu tên và nguyên liệu báo MSG01, không gọi API', async () => {
    useLocalSearchParams.mockReturnValue({});
    await setup(<AdminTemplateForm />);
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getAllByText('Vui lòng nhập đầy đủ các trường bắt buộc.').length).toBe(2);
    expect(admin.createAdminTemplate).not.toHaveBeenCalled();
  });

  it('thêm mới đủ: chọn thực phẩm dùng chung (không có thực phẩm riêng), lượng, lưu Nháp', async () => {
    useLocalSearchParams.mockReturnValue({});
    (admin.createAdminTemplate as jest.Mock).mockResolvedValue({});
    await setup(<AdminTemplateForm />);
    await fireEvent.changeText(screen.getByLabelText('Tên món *'), 'Cà chua xào');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm nguyên liệu' }));
    expect(screen.queryByRole('button', { name: 'Rau riêng' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Cà chua' }));
    await fireEvent.changeText(screen.getByLabelText('Lượng Cà chua'), '250');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(admin.createAdminTemplate).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Cà chua xào', status: 'draft', ingredients: [{ foodId: 'f-ca', unitId: 'u-g', quantity: '250.00', optional: false }],
    })));
  });

  it('xóa công thức mẫu qua hộp thoại', async () => {
    (admin.deleteAdminTemplate as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminTemplateForm />);
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa công thức mẫu' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(admin.deleteAdminTemplate).toHaveBeenCalledWith('t1'));
  });
});
