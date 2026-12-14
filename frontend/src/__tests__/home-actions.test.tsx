import { router } from 'expo-router';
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
  useShoppingLists: () => ({ data: [{ id: 'done', status: 'completed' }, { id: 'active', name: 'Chợ chiều', status: 'shopping' }], refetch: jest.fn() }),
  useShoppingList: () => ({ data: { items: [{ status: 'assigned' }, { status: 'purchased' }] }, refetch: jest.fn() }),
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
