import { useFocusEffect } from 'expo-router';
import { renderHook } from '@testing-library/react-native';

import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));

it('refreshes only the latest queries when a retained tab regains focus', async () => {
  const previous = jest.fn();
  const current = jest.fn();
  const mounted = await renderHook<void, { refetch: () => void }>(({ refetch }) => useRefetchOnFocus(refetch), {
    initialProps: { refetch: previous },
  });
  await mounted.rerender({ refetch: current });
  jest.mocked(useFocusEffect).mock.lastCall?.[0]();
  expect(current).toHaveBeenCalledTimes(1);
  expect(previous).not.toHaveBeenCalled();
});
