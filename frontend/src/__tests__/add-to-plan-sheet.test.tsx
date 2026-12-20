import type { ComponentProps } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AddToPlanSheet } from '@/features/plan/AddToPlanSheet';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/groups/queries', () => ({ useSpaceDetail: jest.fn() }));
jest.mock('@/features/plan/plan', () => ({ ...jest.requireActual('@/features/plan/plan'), addMeal: jest.fn(), fetchMeals: jest.fn(), updateMeal: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const plan = jest.requireMock('@/features/plan/plan');
const home = jest.requireMock('@/features/home/queries');
const groups = jest.requireMock('@/features/groups/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

async function setup(recipe: any = { id: 'r1', name: 'Canh chua cá lóc' }, initial?: ComponentProps<typeof AddToPlanSheet>['initial']) {
  const onClose = jest.fn();
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><AddToPlanSheet visible recipe={recipe} initial={initial} onClose={onClose} /></QueryClientProvider></SafeAreaProvider>);
  return { onClose };
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', kind: 'family' } });
  groups.useSpaceDetail.mockReturnValue({ data: { members: [{}, {}, {}] } });
  plan.addMeal.mockResolvedValue({ id: 'm1' });
  plan.fetchMeals.mockResolvedValue([]);
  plan.updateMeal.mockResolvedValue({ id: 'm9' });
});

describe('UC18 · 03 Thêm vào lịch (sheet dùng chung)', () => {
  it('mặc định hôm nay, bữa Tối, khẩu phần bằng số thành viên', async () => {
    await setup();
    expect(screen.getByText('Thêm Canh chua cá lóc vào lịch')).toBeTruthy();
    expect(screen.getByLabelText('Ngày').props.value).toBe('08/12/2025');
    expect(screen.getByRole('button', { name: 'Tối' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('dùng bữa phù hợp của công thức; không gian Cá nhân khẩu phần 1', async () => {
    home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', kind: 'personal' } });
    await setup({ id: 'r1', name: 'Bánh mì', mealSlot: 'breakfast' });
    expect(screen.getByRole('button', { name: 'Sáng' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByText('1')).toBeTruthy();
  });

  it('giữ ngày, bữa và khẩu phần đã dùng để gợi ý bằng AI', async () => {
    await setup(undefined, { date: '2025-12-09', mealSlot: 'lunch', servings: 2 });
    expect(screen.getByLabelText('Ngày').props.value).toBe('09/12/2025');
    expect(screen.getByRole('button', { name: 'Trưa' }).props.accessibilityState.selected).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(plan.addMeal).toHaveBeenCalledWith('s1', { recipeId: 'r1', date: '2025-12-09', mealSlot: 'lunch', servings: 2 }));
  });

  it('thêm thành công: gửi M02, MSG10, đóng sheet và mở tab Kế hoạch', async () => {
    const { onClose } = await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trưa' }));
    await fireEvent.changeText(screen.getByLabelText('Ngày'), '10/12/2025');
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng số khẩu phần' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await waitFor(() => expect(plan.addMeal).toHaveBeenCalledWith('s1', { recipeId: 'r1', date: '2025-12-10', mealSlot: 'lunch', servings: 4 }));
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    expect(onClose).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith('/(app)/plan');
  });

  it('E01b: ngày ngoài khoảng hiện MSG28 và không gọi API', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Ngày'), '01/12/2025');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    expect(screen.getByText('Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Ngày'), '10/02/2026');
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    expect(plan.addMeal).not.toHaveBeenCalled();
  });

  it('E03: món trùng trong bữa hỏi; "Tăng khẩu phần" cộng dồn thay vì thêm dòng mới', async () => {
    plan.fetchMeals.mockResolvedValue([{ id: 'm9', recipeId: 'r1', name: 'Canh chua cá lóc', date: '2025-12-08', mealSlot: 'dinner', servings: 4, status: 'planned', version: 2 }]);
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await screen.findByText('Món đã có trong bữa');
    expect(screen.getByText('Canh chua cá lóc đã có trong bữa tối T2 08/12 (4 khẩu phần).')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng khẩu phần' }));
    await waitFor(() => expect(plan.updateMeal).toHaveBeenCalledWith('s1', expect.objectContaining({ id: 'm9' }), { servings: 7 }));
    expect(plan.addMeal).not.toHaveBeenCalled();
  });

  it('E03: "Thêm dòng mới" vẫn thêm món', async () => {
    plan.fetchMeals.mockResolvedValue([{ id: 'm9', recipeId: 'r1', name: 'Canh chua cá lóc', date: '2025-12-08', mealSlot: 'dinner', servings: 4, status: 'planned', version: 2 }]);
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Thêm dòng mới' }));
    await waitFor(() => expect(plan.addMeal).toHaveBeenCalled());
  });

  it('mất kết nối hiện MSG33 trong sheet', async () => {
    plan.addMeal.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
  });
});
