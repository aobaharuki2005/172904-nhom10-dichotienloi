import { router, useFocusEffect } from 'expo-router';
import { fireEvent, render, screen } from '@testing-library/react-native';

import Home from '@/app/(app)/home';

jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));
jest.mock('@/features/plan/AddMealSheet', () => ({
  AddMealSheet: () => {
    const { Text } = require('react-native');
    return <Text>Thêm món vào lịch</Text>;
  },
}));
jest.mock('@/features/home/TabHeader', () => ({ TabHeader: () => null }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: () => ({ spaceId: 'space' }), useExpirySummary: () => ({ refetch: jest.fn() }) }));
jest.mock('@/features/shopping/queries', () => ({
  useShoppingLists: jest.fn(() => ({ data: [{ id: 'done', status: 'completed' }, { id: 'active', name: 'Chợ chiều', status: 'shopping', remainingItemCount: 1 }], refetch: jest.fn() })),
  useShoppingList: jest.fn(() => ({ refetch: jest.fn() })),
}));
jest.mock('@/features/plan/queries', () => ({ useMeals: () => ({}), useSuggestions: () => ({
  data: { items: [{ recipe: { id: 'r1', name: 'Canh chua', cookMinutes: 20 }, missing: [] }] },
  refetch: jest.fn(),
}) }));

it('vào thẳng bản thêm mặt hàng và công thức từ Trang chủ', async () => {
  await render(<Home />);
  await fireEvent.press(screen.getByRole('button', { name: 'Thêm món cần mua' }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/shopping-item-add', params: { listId: 'active' } });
  expect(screen.getByText('Còn 1 món cần mua')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Canh chua' }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 'r1' } });
  await fireEvent.press(screen.getByRole('button', { name: 'Lên bữa' }));
  expect(screen.getByText('Thêm món vào lịch')).toBeTruthy();
});

it('cho thử lại phần chưa tải và vẫn mở được công thức đã tải', async () => {
  const { useShoppingLists } = jest.requireMock('@/features/shopping/queries');
  const refetch = jest.fn();
  useShoppingLists.mockReturnValueOnce({ isError: true, refetch });
  await render(<Home />);
  await fireEvent.press(screen.getByRole('button', { name: 'Thử tải lại' }));
  expect(refetch).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Canh chua' })).toBeTruthy();
});

it('uses automatic loading on first focus and refreshes on return', async () => {
  const { useShoppingLists } = jest.requireMock('@/features/shopping/queries');
  const refetch = jest.fn();
  useShoppingLists.mockReturnValueOnce({ data: [], refetch });
  await render(<Home />);
  const focus = jest.mocked(useFocusEffect).mock.lastCall?.[0];
  expect(focus).toBeDefined();
  focus?.();
  expect(refetch).not.toHaveBeenCalled();
  focus?.();
  expect(refetch).toHaveBeenCalledTimes(1);
});
