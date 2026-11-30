import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ShoppingFromPlan from '@/app/shopping-from-plan';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ from: '2025-12-08', to: '2025-12-14' }) }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ useCatalog: jest.fn(), unitName: (_c: any, id: string) => (id === 'u-kg' ? 'kg' : 'g') }));
jest.mock('@/features/shopping/queries', () => ({ useShoppingLists: jest.fn() }));
jest.mock('@/features/plan/plan', () => ({ ...jest.requireActual('@/features/plan/plan'), previewShoppingFromPlan: jest.fn(), confirmShoppingFromPlan: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const plan = jest.requireMock('@/features/plan/plan');
const home = jest.requireMock('@/features/home/queries');
const sq = jest.requireMock('@/features/shopping/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const preview = {
  suggestedPlannedDate: '2025-12-08',
  skippedMeals: [{ mealId: 'x', name: 'Ăn ngoài', mealDate: '2025-12-13' }],
  lines: [
    { foodId: 'f1', name: 'Cá basa', shortQty: 0.5, unitId: 'u-kg', neededBy: '2025-12-09', meals: [{ mealId: 'm1', name: 'Cá kho', mealDate: '2025-12-09' }] },
    { foodId: 'f2', name: 'Me', shortQty: 30, unitId: 'u-g', neededBy: '2025-12-10', meals: [{ mealId: 'm2', name: 'Canh chua cá lóc', mealDate: '2025-12-10' }] },
  ],
};

async function setup() {
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><ShoppingFromPlan /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', name: 'Nhóm Gia đình' } });
  jest.requireMock('@/features/catalog/queries').useCatalog.mockReturnValue({ data: {} });
  sq.useShoppingLists.mockReturnValue({ data: [{ id: 'l1', name: 'Chợ đầu tuần', plannedDate: '2025-12-08', status: 'shopping' }], refetch: jest.fn() });
  plan.previewShoppingFromPlan.mockResolvedValue(preview);
  plan.confirmShoppingFromPlan.mockResolvedValue({ listId: 'new1' });
});

describe('UC10 · A2 danh sách đề xuất', () => {
  it('hiện dòng đề xuất, ghi chú món bị bỏ qua, ngày đề xuất', async () => {
    await setup();
    await screen.findByText('Cá basa');
    expect(screen.getByText('Dùng cho: Cá kho · T3 09/12')).toBeTruthy();
    expect(screen.getByText('1 món không gắn công thức (Ăn ngoài · T7 13/12) đã được bỏ qua.')).toBeTruthy();
    expect(screen.getByLabelText('Ngày dự kiến mua (đề xuất)').props.value).toBe('08/12/2025');
    expect(screen.getByLabelText('Số lượng Cá basa').props.value).toBe('0,5');
  });

  it('Tạo danh sách: chỉ gửi dòng đã chọn với lượng đã sửa, mở danh sách mới, toast MSG10', async () => {
    await setup();
    await screen.findByText('Cá basa');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Me' }));
    await fireEvent.changeText(screen.getByLabelText('Số lượng Cá basa'), '0,7');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo danh sách' }));
    await waitFor(() => expect(plan.confirmShoppingFromPlan).toHaveBeenCalledWith('s1', '2025-12-08', '2025-12-14', [{ foodId: 'f1', unitId: 'u-kg', quantity: '0.70' }], { plannedDate: '2025-12-08', name: 'Mua cho tuần 08/12 – 14/12' }));
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/shopping-list', params: { id: 'new1' } });
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('lượng sai hiện MSG16 dưới dòng và không gọi API', async () => {
    await setup();
    await screen.findByText('Cá basa');
    await fireEvent.changeText(screen.getByLabelText('Số lượng Cá basa'), '0,555');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo danh sách' }));
    expect(screen.getByText('Số lượng phải là số dương, tối đa hai chữ số thập phân.')).toBeTruthy();
    expect(plan.confirmShoppingFromPlan).not.toHaveBeenCalled();
  });

  it('E02: gộp vào danh sách trong khoảng', async () => {
    await setup();
    await screen.findByText('Cá basa');
    await fireEvent.press(screen.getByRole('button', { name: 'Gộp vào danh sách có sẵn' }));
    expect(screen.getByText('Mặt hàng trùng sẽ được cộng dồn (BR09).')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Gộp' }));
    await waitFor(() => expect(plan.confirmShoppingFromPlan).toHaveBeenCalledWith('s1', '2025-12-08', '2025-12-14', expect.any(Array), { listId: 'l1' }));
  });

  it('E04/MSG35: hộp thoại "Dữ liệu đã thay đổi" khi danh sách đích vừa đổi', async () => {
    plan.confirmShoppingFromPlan.mockRejectedValue(new ApiError({ kind: 'http', status: 409, code: 4090, message: 'x' }));
    await setup();
    await screen.findByText('Cá basa');
    await fireEvent.press(screen.getByRole('button', { name: 'Gộp vào danh sách có sẵn' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Gộp' }));
    await screen.findByText('Dữ liệu đã thay đổi');
    expect(screen.getByRole('button', { name: 'Chọn lại danh sách' })).toBeTruthy();
  });

  it('E01b: tủ đã đủ nguyên liệu hiện MSG15', async () => {
    plan.previewShoppingFromPlan.mockResolvedValue({ suggestedPlannedDate: '2025-12-08' });
    await setup();
    await screen.findByText('Không cần mua thêm');
    expect(screen.getByText('Tủ lạnh đã có đủ nguyên liệu cho các bữa ăn đã chọn.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Về Kế hoạch' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('mất kết nối khi xem trước hiện MSG33 kèm Thử lại', async () => {
    plan.previewShoppingFromPlan.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup();
    await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
    await fireEvent.press(screen.getByText('Thử lại'));
    await screen.findByText('Cá basa');
  });
});
