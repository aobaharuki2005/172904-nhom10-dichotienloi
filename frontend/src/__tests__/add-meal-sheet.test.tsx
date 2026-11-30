import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AddMealSheet } from '@/features/plan/AddMealSheet';
import { useToastStore } from '@/state/toast';

jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/groups/queries', () => ({ useSpaceDetail: jest.fn() }));
jest.mock('@/features/recipes/queries', () => ({ useRecipes: jest.fn() }));
jest.mock('@/features/plan/queries', () => ({ ...jest.requireActual('@/features/plan/queries'), useRecipeChecks: jest.fn(), useSuggestions: jest.fn() }));
jest.mock('@/features/plan/plan', () => ({ ...jest.requireActual('@/features/plan/plan'), addMeal: jest.fn(), updateMeal: jest.fn() }));

const plan = jest.requireMock('@/features/plan/plan');
const home = jest.requireMock('@/features/home/queries');
const groups = jest.requireMock('@/features/groups/queries');
const rq = jest.requireMock('@/features/recipes/queries');
const pq = jest.requireMock('@/features/plan/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const r = (id: string, name: string) => ({ id, name, cookMinutes: 30, servings: 2 });
const fav = [r('r1', 'Trứng xào cà chua'), r('r2', 'Thịt kho')];
const all = { space: [r('r1', 'Trứng xào cà chua'), r('r3', 'Canh chua cá lóc')], template: [r('t1', 'Cá kho')] };

const suggestions = (fallback = 'none', items: any[] = [{ recipe: r('r3', 'Canh chua cá lóc'), missing: [{ name: 'Me' }], expiringUsed: [] }, { recipe: r('r1', 'Trứng xào cà chua'), missing: [], expiringUsed: [] }]) => ({ data: { items, meta: { fallback, theta: 0.6 } }, isLoading: false, isError: false });

/** `tab`: thẻ mở ngay sau khi render (mặc định Yêu thích để giữ các kịch bản cũ; sheet thật mở ở Gợi ý). */
async function setup(slotMeals: any[] = [], tab: string | null = 'Yêu thích') {
  const onClose = jest.fn();
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><AddMealSheet visible date="2025-12-12" slot="dinner" slotMeals={slotMeals} onClose={onClose} /></QueryClientProvider></SafeAreaProvider>);
  if (tab) await fireEvent.press(screen.getByRole('tab', { name: tab }));
  return { onClose };
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', kind: 'family' } });
  groups.useSpaceDetail.mockReturnValue({ data: { members: [{}, {}, {}] } });
  rq.useRecipes.mockImplementation((source: string) => ({ data: source === 'favorite' ? fav : (all as any)[source], isLoading: false }));
  pq.useRecipeChecks.mockReturnValue({ 'r1:3': { state: 'ok', shortages: [] }, 'r2:3': { state: 'short', shortages: ['Thịt ba chỉ 125 g'] } });
  pq.useSuggestions.mockReturnValue(suggestions());
  plan.addMeal.mockResolvedValue({ id: 'n' });
});

describe('UC17 · A2 Chọn món', () => {
  it('tiêu đề theo ô, mở sẵn thẻ Gợi ý, thẻ Yêu thích có dòng Đủ/Thiếu, khẩu phần mặc định = số thành viên', async () => {
    await setup([], null);
    expect(screen.getByText('Thêm món · Tối T6 12/12')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Gợi ý cho bạn' }).props.accessibilityState.selected).toBe(true);
    await fireEvent.press(screen.getByRole('tab', { name: 'Yêu thích' }));
    expect(screen.getByText('Đủ nguyên liệu')).toBeTruthy();
    expect(screen.getByText('Thiếu 1 nguyên liệu')).toBeTruthy();
    expect(screen.getByLabelText('Khẩu phần').props.value).toBe('3');
  });

  it('thẻ Gợi ý liệt kê món theo M05 với nhãn Thiếu/Đủ; chọn rồi Thêm theo công thức đó', async () => {
    await setup([], null);
    expect(pq.useSuggestions).toHaveBeenCalledWith({ date: '2025-12-12', mealSlot: 'dinner', servings: 3 }, true);
    expect(screen.getByText('Thiếu 1 nguyên liệu')).toBeTruthy();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Canh chua cá lóc' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(plan.addMeal).toHaveBeenCalledWith('s1', { recipeId: 'r3', date: '2025-12-12', mealSlot: 'dinner', servings: 3 }));
  });

  it('thẻ Gợi ý khi tủ trống hoặc không món đạt ngưỡng: câu giải thích', async () => {
    pq.useSuggestions.mockReturnValue(suggestions('empty_pantry', []));
    await setup([], null);
    expect(screen.getByText('Tủ lạnh đang trống. Thêm thực phẩm để nhận gợi ý phù hợp hơn.')).toBeTruthy();
    pq.useSuggestions.mockReturnValue(suggestions('below_threshold'));
    await fireEvent.press(screen.getByRole('tab', { name: 'Yêu thích' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Gợi ý cho bạn' }));
    expect(screen.getByText('Chưa có món nào phù hợp với thực phẩm hiện có. Dưới đây là các món gần đủ nguyên liệu nhất.')).toBeTruthy();
  });

  it('Tất cả công thức gộp công thức của tôi và mẫu', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Tất cả công thức' }));
    expect(screen.getByText('Cá kho')).toBeTruthy();
    expect(screen.getByText('Canh chua cá lóc')).toBeTruthy();
  });

  it('chọn nhiều món rồi Thêm: M02 cho từng món, MSG10, đóng sheet', async () => {
    const { onClose } = await setup();
    expect(screen.getByRole('button', { name: 'Thêm' }).props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Trứng xào cà chua' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Thịt kho' }));
    await fireEvent.changeText(screen.getByLabelText('Khẩu phần'), '4');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(plan.addMeal).toHaveBeenCalledTimes(2));
    expect(plan.addMeal).toHaveBeenCalledWith('s1', { recipeId: 'r1', date: '2025-12-12', mealSlot: 'dinner', servings: 4 });
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    expect(onClose).toHaveBeenCalled();
  });

  it('khẩu phần sai hiện lỗi và không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Thịt kho' }));
    await fireEvent.changeText(screen.getByLabelText('Khẩu phần'), '25');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    expect(screen.getByText('Số khẩu phần không hợp lệ: số nguyên từ 1 đến 20.')).toBeTruthy();
    expect(plan.addMeal).not.toHaveBeenCalled();
  });

  it('E03: món trùng trong bữa hỏi "Món đã có trong bữa"', async () => {
    plan.updateMeal.mockResolvedValue({ id: 'e1', servings: 7, version: 3 });
    await setup([{ id: 'e1', recipeId: 'r2', name: 'Thịt kho', date: '2025-12-12', mealSlot: 'dinner', servings: 4, status: 'planned', version: 2 }]);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Thịt kho' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await screen.findByText('Món đã có trong bữa');
    expect(screen.getByText('Thịt kho đã có trong bữa tối T6 12/12 (4 khẩu phần).')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng khẩu phần' }));
    await waitFor(() => expect(plan.updateMeal).toHaveBeenCalledWith('s1', expect.objectContaining({ id: 'e1' }), { servings: 7 }));
  });
});

describe('UC17 · E02a Nhập tên món tự do', () => {
  it('chuyển sang ô tên tự do, thiếu tên hiện MSG01, hợp lệ thêm món không gắn công thức', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Hoặc nhập tên món tự do' }));
    expect(screen.getByText('Món không gắn công thức, không đối chiếu nguyên liệu')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    expect(screen.getByText('Vui lòng nhập đầy đủ các trường bắt buộc.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tên món tự do *'), 'Ăn ngoài');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(plan.addMeal).toHaveBeenCalledWith('s1', { name: 'Ăn ngoài', date: '2025-12-12', mealSlot: 'dinner', servings: 3 }));
  });
});
