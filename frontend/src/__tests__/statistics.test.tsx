import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import StatisticsScreen from '@/app/statistics';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useFocusEffect: jest.fn() }));
jest.mock('@/features/reports/queries', () => ({ useReport: jest.fn() }));
jest.mock('@/features/reports/exportFlow', () => ({ runExport: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/reports/reports', () => ({ ...jest.requireActual('@/features/reports/reports'), presetRange: (p: string) => (p === 'week' ? { from: '2025-12-08', to: '2025-12-14' } : { from: '2025-12-01', to: '2025-12-31' }) }));

const reports = jest.requireMock('@/features/reports/queries');
const exportFlow = jest.requireMock('@/features/reports/exportFlow');
const home = jest.requireMock('@/features/home/queries');
const catalogQueries = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const summary = { from: '2025-11-01', to: '2025-11-30', totalCost: 0, quantities: {}, lots: 0, unpricedLots: 0, cookedMeals: 0, wasteRate: 0 };
const base = { ...summary, groupBy: 'week', from: '2025-12-01', to: '2025-12-31', previous: summary, change: { totalCost: 0, quantities: {}, lots: 0, unpricedLots: 0, cookedMeals: 0, wasteRate: 0 }, categories: null, series: [], topFoods: [], reasons: [], empty: false };

const waste = {
  ...base, type: 'waste', lots: 5, totalCost: 86000, wasteRate: 0.1, unpricedLots: 1,
  previous: { ...summary, lots: 4, totalCost: 97727 }, change: { ...base.change, lots: 1, totalCost: -11727 },
  series: [{ period: '2025-12-01', totalCost: 70000, quantities: {} }, { period: '2025-12-08', totalCost: 16000, quantities: {} }],
  reasons: [{ reason: 'Hết hạn', lots: 4, totalCost: 70000 }, { reason: 'Hỏng', lots: 1, totalCost: 16000 }],
  topFoods: [{ foodId: 'f1', name: 'Rau muống', dimension: 'count', quantity: 2, totalCost: 20000 }, { foodId: 'f2', name: 'Hành lá', dimension: 'count', quantity: 1, totalCost: 0 }],
};
const consumption = {
  ...base, type: 'consumption', groupBy: 'day', lots: 20, cookedMeals: 18, quantities: { mass: 9800, count: 27 },
  series: [{ period: '2025-12-01', totalCost: 0, quantities: { mass: 1200 } }, { period: '2025-12-02', totalCost: 0, quantities: { mass: 1800 } }],
  categories: [{ categoryId: 'c1', name: 'Rau củ', totalCost: 0, quantities: { mass: 3500 } }, { categoryId: 'c2', name: 'Thực phẩm khác', totalCost: 0, quantities: { mass: 6500 } }],
  topFoods: [{ foodId: 'f1', name: 'Gạo', dimension: 'mass', quantity: 3200, totalCost: 0 }],
};
const spending = {
  ...base, type: 'spending', totalCost: 1250000, lots: 42,
  series: [{ period: '2025-12-01', totalCost: 1165000, quantities: {} }],
  categories: [{ categoryId: 'c1', name: 'Rau củ', totalCost: 300000, quantities: {} }, { categoryId: 'c2', name: 'Thực phẩm khác', totalCost: 950000, quantities: {} }],
  topFoods: [{ foodId: 'f1', name: 'Trứng gà', dimension: 'count', quantity: 30, totalCost: 180000 }],
};

function mockReports(byType: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  reports.useReport.mockImplementation((type: string) => ({ data: byType[type], isLoading: false, isError: false, isSuccess: true, refetch: jest.fn(), ...extra }));
}

async function setup(kind = 'family') {
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', kind, name: 'Nhóm Gia đình', role: 'leader' }, spaces: [] });
  catalogQueries.useCatalog.mockReturnValue({ data: { categories: [{ id: 'c1', name: 'Rau củ' }, { id: 'c2', name: 'Thực phẩm khác' }], units: [] } });
  await render(<SafeAreaProvider initialMetrics={metrics}><StatisticsScreen /></SafeAreaProvider>);
}

beforeEach(() => jest.clearAllMocks());

describe('UC21 · Thống kê', () => {
  it('tab Mua sắm (mặc định): tổng chi tiêu, mặt hàng nhiều nhất, cơ cấu, ghi chú BR21, không có nút Xuất', async () => {
    mockReports({ spending: { ...spending, unpricedLots: 3 } });
    await setup();
    expect(screen.getByText('Thống kê')).toBeTruthy();
    expect(screen.getByText('1.250.000 ₫')).toBeTruthy();
    expect(screen.getByText('42 lô đã mua')).toBeTruthy();
    expect(screen.getAllByText('Trứng gà').length).toBeGreaterThan(0);
    expect(screen.getByText('Thực phẩm khác · 76%')).toBeTruthy();
    expect(screen.getByText('Rau củ · 24%')).toBeTruthy();
    expect(screen.getByText('3 lô thiếu đơn giá – chỉ tính vào số lượng, không cộng vào giá trị (BR21).')).toBeTruthy();
    expect(screen.queryByText('Xuất báo cáo')).toBeNull();
    expect(screen.getAllByText('01/12 – 31/12/2025').length).toBeGreaterThan(0);
  });

  it('tab Tiêu thụ: số bữa đã nấu, xu hướng chỉ nhóm khối lượng, ghi chú phần không vẽ, thực phẩm nhiều nhất', async () => {
    mockReports({ spending, consumption });
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Tiêu thụ' }));
    expect(screen.getByText('18')).toBeTruthy();
    expect(screen.getByText('Nhóm khối lượng (kg) · 01/12 – 31/12/2025')).toBeTruthy();
    expect(screen.getByText('Không vẽ: 27 cái (khác nhóm đại lượng, BR16).')).toBeTruthy();
    expect(screen.getByText('Rau củ · 35%')).toBeTruthy();
    expect(screen.getByText('1. Gạo')).toBeTruthy();
    expect(screen.getByText('3,2 kg')).toBeTruthy();
    expect(screen.getByText('Tất cả loại')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xuất báo cáo' })).toBeTruthy();
  });

  it('lọc loại thực phẩm gửi categoryId', async () => {
    mockReports({ consumption });
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Tiêu thụ' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Loại thực phẩm' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Rau củ' }));
    const last = reports.useReport.mock.calls.at(-1);
    expect(last[0]).toBe('consumption');
    expect(last[1].categoryId).toBe('c1');
  });

  it('tab Lãng phí: thẻ chỉ số, thay đổi so với tháng trước, lý do, bị bỏ nhiều nhất', async () => {
    mockReports({ waste });
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Lãng phí' }));
    expect(screen.getByText('86.000 ₫')).toBeTruthy();
    expect(screen.getByText('+1 so với tháng trước')).toBeTruthy();
    expect(screen.getByText('−12% so với tháng trước')).toBeTruthy();
    expect(screen.getByText('10%')).toBeTruthy();
    expect(screen.getByText('5/50 lô nhập tủ')).toBeTruthy();
    expect(screen.getByText('Hết hạn 4')).toBeTruthy();
    expect(screen.getByText('Hỏng 1')).toBeTruthy();
    expect(screen.getByText('Khác 0')).toBeTruthy();
    expect(screen.getByText('2 cái · 20.000 ₫')).toBeTruthy();
    expect(screen.getByText('1 cái · chưa đủ thông tin giá')).toBeTruthy();
    expect(screen.getByText('1 lô thiếu đơn giá – chỉ tính vào số lượng, không cộng vào giá trị (BR21).')).toBeTruthy();
  });

  it('E03b: không có lô bị bỏ → "Tuyệt vời!" và nút Xuất mờ', async () => {
    mockReports({ waste: { ...base, type: 'waste', empty: true } });
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Lãng phí' }));
    expect(screen.getByText('Tuyệt vời!')).toBeTruthy();
    expect(screen.getByText('Gia đình chưa bỏ đi thực phẩm nào trong khoảng thời gian này.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xuất báo cáo' }).props.accessibilityState.disabled).toBe(true);
  });

  it('E02: tab Tiêu thụ không có dữ liệu → MSG26', async () => {
    mockReports({ consumption: { ...base, type: 'consumption', empty: true } });
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Tiêu thụ' }));
    expect(screen.getByText('Chưa có dữ liệu trong khoảng thời gian đã chọn.')).toBeTruthy();
  });

  it('mất kết nối → MSG33 và Thử lại tải lại', async () => {
    const refetch = jest.fn();
    const { ApiError } = jest.requireActual('@/api/errors');
    reports.useReport.mockReturnValue({ data: undefined, isLoading: false, isError: true, isSuccess: false, error: new ApiError({ status: 0, code: 0, message: 'x', isOffline: true }), refetch });
    await setup();
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(refetch).toHaveBeenCalled();
  });

  it('E01 (B2): khoảng quá 12 tháng hiện MSG25, hợp lệ thì áp dụng và gọi báo cáo với khoảng mới', async () => {
    mockReports({ waste });
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Lãng phí' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tùy chọn' }));
    await fireEvent.changeText(screen.getByLabelText('Từ ngày'), '01/09/2024');
    await fireEvent.changeText(screen.getByLabelText('Đến ngày'), '08/12/2025');
    await fireEvent.press(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(screen.getByText('Khoảng thời gian không hợp lệ. Vui lòng chọn tối đa 12 tháng.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Từ ngày'), '01/09/2025');
    await fireEvent.press(screen.getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(reports.useReport.mock.calls.at(-1)[1]).toMatchObject({ from: '2025-09-01', to: '2025-12-08' }));
    expect(screen.getAllByText('01/09 – 08/12/2025').length).toBeGreaterThan(0);
  });
});

describe('UC22 · Xuất báo cáo', () => {
  async function openExport() {
    mockReports({ waste });
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Lãng phí' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xuất báo cáo' }));
  }

  it('chọn PDF gọi xuất với loại, khoảng và định dạng', async () => {
    exportFlow.runExport.mockResolvedValue({ kind: 'shared' });
    await openExport();
    expect(screen.getByRole('button', { name: 'CSV – bảng dữ liệu' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'PDF – có biểu đồ' }));
    await waitFor(() => expect(exportFlow.runExport).toHaveBeenCalled());
    expect(exportFlow.runExport.mock.calls[0][0]).toMatchObject({ spaceId: 's1', type: 'waste', format: 'pdf', range: { from: '2025-12-01', to: '2025-12-31' } });
  });

  it('E01: kết xuất thất bại hiện câu lỗi, Thử lại gọi lại, Đóng tắt hộp thoại', async () => {
    exportFlow.runExport.mockResolvedValueOnce({ kind: 'failed', message: 'Không thể tạo tệp báo cáo. Vui lòng thử lại.' }).mockResolvedValueOnce({ kind: 'shared' });
    await openExport();
    await fireEvent.press(screen.getByRole('button', { name: 'CSV – bảng dữ liệu' }));
    expect(await screen.findByText('Không thể tạo tệp báo cáo. Vui lòng thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(exportFlow.runExport).toHaveBeenCalledTimes(2));
    expect(exportFlow.runExport.mock.calls[1][0].format).toBe('csv');
    await waitFor(() => expect(screen.queryByText('Không thể tạo tệp báo cáo. Vui lòng thử lại.')).toBeNull());
  });
});
