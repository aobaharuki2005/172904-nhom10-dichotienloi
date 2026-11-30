import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AdminUnits from '@/app/admin/units';
import AdminUnitForm from '@/app/admin/unit';
import * as admin from '@/features/admin/admin';
import { baseUnitName, formatFactor, groupUnits, needsImpactConfirm, parseFactor, unitSubtitle, validateUnit } from '@/features/admin/units';
import { ApiError } from '@/api';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({ id: 'u-lang' })),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/admin/queries', () => ({ useAdminUnits: jest.fn() }));
jest.mock('@/features/admin/admin', () => ({
  ...jest.requireActual('@/features/admin/admin'),
  createAdminUnit: jest.fn(),
  updateAdminUnit: jest.fn(),
  deleteAdminUnit: jest.fn(),
}));

const { useAdminUnits } = jest.requireMock('@/features/admin/queries');
const { router, useLocalSearchParams } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const unit = (id: string, name: string, dimension: string, f: number, extra: Record<string, unknown> = {}) => ({ id, name, dimension, factor_to_base: f, is_base: false, active: true, ...extra });
const DATA = [
  unit('u-kg', 'kg', 'mass', 1000),
  unit('u-g', 'g', 'mass', 1, { is_base: true }),
  unit('u-lang', 'lạng', 'mass', 100),
  unit('u-ml', 'ml', 'volume', 1, { is_base: true }),
  unit('u-cai', 'cái', 'count', 1, { is_base: true }),
  unit('u-bo', 'bó', 'count', 1, { active: false }),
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
  useLocalSearchParams.mockReturnValue({ id: 'u-lang' });
  useAdminUnits.mockReturnValue({ data: DATA, isLoading: false, isError: false, refetch: jest.fn() });
});

describe('UC23-B · logic đơn vị', () => {
  it('nhóm theo đại lượng, đơn vị cơ sở đứng đầu', () => {
    const g = groupUnits(DATA as never);
    expect(g.map((x) => x.label)).toEqual(['Khối lượng', 'Thể tích', 'Số đếm']);
    expect(g[0].units.map((u) => u.name)).toEqual(['g', 'lạng', 'kg']);
  });
  it('dòng phụ, hệ số hiển thị không dấu nghìn và đọc lại được', () => {
    expect(unitSubtitle(DATA[2] as never, DATA as never)).toBe('1 lạng = 100 g');
    expect(unitSubtitle(DATA[1] as never, DATA as never)).toBe('Đơn vị cơ sở');
    expect(baseUnitName(DATA as never, 'volume')).toBe('ml');
    expect(formatFactor(1000)).toBe('1000');
    expect(formatFactor(0.0625)).toBe('0,0625');
    expect(parseFactor(formatFactor(1000))).toBe('1000');
    expect(parseFactor(formatFactor(0.0625))).toBe('0.0625');
  });
  it('hệ số dương tối đa 4 chữ số thập phân', () => {
    expect(parseFactor('100')).toBe('100');
    expect(parseFactor('0,5')).toBe('0.5');
    for (const bad of ['0', '', '-1', '1,23456', 'abc']) expect(parseFactor(bad)).toBeNull();
    expect(validateUnit('lạng', '', false).factor).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(validateUnit('lạng', '0', false).factor).toBe('Hệ số quy đổi không hợp lệ: số dương, tối đa bốn chữ số thập phân.');
    expect(validateUnit('', '1', true).name).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(validateUnit('g', '', true)).toEqual({});
  });
  it('B3a: đổi hệ số hoặc nhóm cần xác nhận lần hai', () => {
    expect(needsImpactConfirm(DATA[2] as never, { dimension: 'mass', factor: '100' })).toBe(false);
    expect(needsImpactConfirm(DATA[2] as never, { dimension: 'mass', factor: '120' })).toBe(true);
    expect(needsImpactConfirm(DATA[2] as never, { dimension: 'volume', factor: '100' })).toBe(true);
  });
});

describe('UC23-B · màn đơn vị đo', () => {
  it('danh sách nhóm theo đại lượng kèm chip và điều hướng', async () => {
    await setup(<AdminUnits />);
    expect(screen.getByText('Khối lượng')).toBeTruthy();
    expect(screen.getByText('Thể tích')).toBeTruthy();
    expect(screen.getByText('1 lạng = 100 g')).toBeTruthy();
    expect(screen.getByText('Ngừng sử dụng')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm đơn vị đo' }));
    expect(router.push).toHaveBeenCalledWith('/admin/unit');
    await fireEvent.press(screen.getByRole('button', { name: 'lạng' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/admin/unit', params: { id: 'u-lang' } });
  });

  it('sửa hệ số: hỏi xác nhận lần hai rồi PUT với chuỗi hệ số', async () => {
    (admin.updateAdminUnit as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminUnitForm />);
    expect(screen.getByDisplayValue('100')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Hệ số quy đổi *'), '120');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Thay đổi quy đổi?')).toBeTruthy();
    expect(admin.updateAdminUnit).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    await waitFor(() => expect(admin.updateAdminUnit).toHaveBeenCalledWith('u-lang', { name: 'lạng', dimension: 'mass', factorToBase: '120', active: true }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('chỉ đổi tên thì lưu ngay không hỏi', async () => {
    (admin.updateAdminUnit as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminUnitForm />);
    await fireEvent.changeText(screen.getByLabelText('Tên đơn vị *'), 'lượng');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(admin.updateAdminUnit).toHaveBeenCalledWith('u-lang', expect.objectContaining({ name: 'lượng', factorToBase: '100' })));
  });

  it('thêm mới: hệ số sai báo MSG02, đúng gọi createAdminUnit', async () => {
    useLocalSearchParams.mockReturnValue({});
    (admin.createAdminUnit as jest.Mock).mockResolvedValue('new');
    await setup(<AdminUnitForm />);
    await fireEvent.changeText(screen.getByLabelText('Tên đơn vị *'), 'yến');
    await fireEvent.changeText(screen.getByLabelText('Hệ số quy đổi *'), '0');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Hệ số quy đổi không hợp lệ: số dương, tối đa bốn chữ số thập phân.')).toBeTruthy();
    expect(admin.createAdminUnit).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Hệ số quy đổi *'), '10000');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(admin.createAdminUnit).toHaveBeenCalledWith({ name: 'yến', dimension: 'mass', factorToBase: '10000' }));
  });

  it('đơn vị cơ sở: hệ số 1 chỉ đọc, không có Ngừng sử dụng hay Xóa', async () => {
    useLocalSearchParams.mockReturnValue({ id: 'u-g' });
    await setup(<AdminUnitForm />);
    expect(screen.getByText('Đơn vị cơ sở của nhóm luôn có hệ số 1 (BR16)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ngừng sử dụng' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Xóa đơn vị' })).toBeNull();
  });

  it('xóa đơn vị đang dùng: MSG22 rồi Ngừng sử dụng', async () => {
    (admin.deleteAdminUnit as jest.Mock).mockRejectedValue(new ApiError({ kind: 'http', status: 422, code: 4004, message: 'x' }));
    (admin.updateAdminUnit as jest.Mock).mockResolvedValue(undefined);
    await setup(<AdminUnitForm />);
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa đơn vị' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa' }));
    expect(await screen.findByText(/đang được sử dụng nên không thể xóa/)).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Ngừng sử dụng' }).at(-1)!);
    await waitFor(() => expect(admin.updateAdminUnit).toHaveBeenCalledWith('u-lang', { name: 'lạng', dimension: 'mass', factorToBase: '100', active: false }));
  });

  it('tên trùng báo MSG02 dưới ô tên', async () => {
    useLocalSearchParams.mockReturnValue({});
    (admin.createAdminUnit as jest.Mock).mockRejectedValue(new ApiError({ kind: 'http', status: 409, code: 4003, message: 'x' }));
    await setup(<AdminUnitForm />);
    await fireEvent.changeText(screen.getByLabelText('Tên đơn vị *'), 'kg');
    await fireEvent.changeText(screen.getByLabelText('Hệ số quy đổi *'), '1000');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Tên đơn vị không hợp lệ: đã tồn tại, vui lòng nhập tên khác.')).toBeTruthy();
  });
});
