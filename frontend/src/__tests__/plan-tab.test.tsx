import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PlanTab } from '@/features/plan/PlanTab';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));
jest.mock('@/features/home/TabHeader', () => ({ TabHeader: () => null }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/plan/queries', () => ({ ...jest.requireActual('@/features/plan/queries'), useMeals: jest.fn(), useRecipeChecks: jest.fn() }));
jest.mock('@/features/plan/AddMealSheet', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return { AddMealSheet: ({ visible, date, slot }: any) => (visible ? React.createElement(Text, null, `SHEET ${slot} ${date}`) : null) };
});
jest.mock('@/features/plan/plan', () => ({ ...jest.requireActual('@/features/plan/plan'), deleteMeal: jest.fn(), restoreMeal: jest.fn(), updateMeal: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const pq = jest.requireMock('@/features/plan/queries');
const plan = jest.requireMock('@/features/plan/plan');
const home = jest.requireMock('@/features/home/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const meal = (o: any = {}) => ({ id: 'm1', recipeId: 'r1', name: 'Thịt kho', date: '2025-12-08', mealSlot: 'dinner', servings: 4, status: 'planned', version: 2, cookedAt: null, cookedBy: null, skippedStock: false, ...o });
const meals = [
  meal({ id: 'a', name: 'Bánh mì', mealSlot: 'breakfast', status: 'cooked' }),
  meal({ id: 'b' }),
  meal({ id: 'c', name: 'Canh chua cá lóc', recipeId: 'r2', date: '2025-12-09' }),
  meal({ id: 'd', name: 'Ăn ngoài', recipeId: null, date: '2025-12-13', mealSlot: 'dinner' }),
];

async function setup(data: any[] = meals, extra: any = {}) {
  pq.useMeals.mockReturnValue({ data, isLoading: false, isError: false, refetch: jest.fn(), ...extra });
  pq.useRecipeChecks.mockReturnValue({ 'r1:4': { state: 'ok', shortages: [] }, 'r2:4': { state: 'short', shortages: ['Me 30 g'] } });
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><PlanTab /></QueryClientProvider></SafeAreaProvider>);
}
const tap = (name: string) => fireEvent(screen.getByLabelText(name), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null, action: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  plan.deleteMeal.mockResolvedValue(undefined);
  plan.restoreMeal.mockResolvedValue({});
});

describe('UC17 · A1 Kế hoạch chế độ tuần', () => {
  it('hiện khoảng tuần, hàng ngày, tên món trong ô và chú giải', async () => {
    await setup();
    expect(screen.getByText('T2 08/12 – CN 14/12')).toBeTruthy();
    expect(screen.getByText('Bánh mì')).toBeTruthy();
    expect(screen.getByText('Thịt kho')).toBeTruthy();
    expect(screen.getByText('Canh chua cá lóc')).toBeTruthy();
    expect(screen.getByText('✓ đủ nguyên liệu    ! thiếu nguyên liệu    Ăn ngoài: món không gắn công thức')).toBeTruthy();
    expect(screen.getAllByText('!')).toHaveLength(1);
  });

  it('chuyển tuần trước/sau đổi khoảng ngày truyền cho M01', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Tuần trước' }));
    expect(screen.getByText('T2 01/12 – CN 07/12')).toBeTruthy();
    expect(pq.useMeals).toHaveBeenLastCalledWith('2025-12-01', '2025-12-07');
    await fireEvent.press(screen.getByRole('button', { name: 'Tuần sau' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tuần sau' }));
    expect(pq.useMeals).toHaveBeenLastCalledWith('2025-12-15', '2025-12-21');
  });

  it('chạm "+" ở ô trống trong cửa sổ mở sheet thêm món', async () => {
    await setup();
    await tap('Thêm món Trưa T3 09/12');
    expect(screen.getByText('SHEET lunch 2025-12-09')).toBeTruthy();
  });

  it('E01b: chạm "+" ở ô quá khứ hiện MSG28 và không mở sheet', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Tuần trước' }));
    await tap('Thêm món Tối T5 04/12');
    expect(useToastStore.getState().message).toBe('Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới.');
    expect(screen.queryByText(/SHEET/)).toBeNull();
  });

  it('chạm ô có món hoặc đầu cột ngày mở chế độ ngày', async () => {
    await setup();
    await tap('Tối T2 08/12: Thịt kho');
    expect(screen.getByText('T2 08/12 · Hôm nay')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sửa Thịt kho' })).toBeTruthy();
  });

  it('mất kết nối hiện MSG33 và Thử lại', async () => {
    const refetch = jest.fn();
    await setup([], { data: undefined, isError: true, refetch });
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Thử lại'));
    expect(refetch).toHaveBeenCalled();
  });
});

describe('UC17 · B1 chế độ ngày, C1, E02', () => {
  async function toDay() {
    await setup();
    await fireEvent.press(screen.getByRole('tab', { name: 'Ngày' }));
  }

  it('món Đã nấu khóa, món Dự kiến có Sửa/Xóa, bữa trống có "Thêm món"', async () => {
    await toDay();
    expect(screen.getByText('Bánh mì')).toBeTruthy();
    expect(screen.getByText('4 khẩu phần · Đủ nguyên liệu')).toBeTruthy();
    expect(screen.getByText('4 khẩu phần · Đã trừ kho · Không sửa được')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sửa Bánh mì' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Thêm món' })).toHaveLength(3);
  });

  it('Sửa mở màn sửa món', async () => {
    await toDay();
    await fireEvent.press(screen.getByRole('button', { name: 'Sửa Thịt kho' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/meal-edit', params: { id: 'b', date: '2025-12-08' } });
  });

  it('UC19 · 01: món Dự kiến có công thức hôm nay có "Đã nấu" mở màn xác nhận; món đã nấu thì không', async () => {
    await toDay();
    await fireEvent.press(screen.getByRole('button', { name: 'Đã nấu Thịt kho' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/cook', params: { mealId: 'b' } });
    expect(screen.queryByRole('button', { name: 'Đã nấu Bánh mì' })).toBeNull();
  });

  it('E02: xóa không hỏi lại, toast có "Hoàn tác" tạo lại món', async () => {
    await toDay();
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa Thịt kho' }));
    await waitFor(() => expect(plan.deleteMeal).toHaveBeenCalledWith('s1', 'b'));
    const t = useToastStore.getState();
    expect(t.message).toBe('Đã xóa Thịt kho.');
    expect(t.action?.label).toBe('Hoàn tác');
    t.action!.onPress();
    await waitFor(() => expect(plan.restoreMeal).toHaveBeenCalledWith('s1', expect.objectContaining({ id: 'b' })));
  });

  it('mất kết nối khi xóa hiện MSG33', async () => {
    plan.deleteMeal.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await toDay();
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa Thịt kho' }));
    await waitFor(() => expect(useToastStore.getState().message).toMatch(/Không thể kết nối tới máy chủ/));
  });
});
