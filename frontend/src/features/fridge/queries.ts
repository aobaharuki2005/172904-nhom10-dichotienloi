import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { useSpaceStore } from '@/state/space';

import { fetchExpiringLots, fetchFoodLots, fetchLots, fetchPantry, type PantryFilter, type SortKey } from './fridge';

const useSignedIn = () => useSessionStore((s) => !!s.session);

export function usePantry(filter: PantryFilter, sort: SortKey) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ['pantry', spaceId, filter, sort], enabled: signedIn && !!spaceId, queryFn: () => fetchPantry(spaceId!, filter, sort) });
}

/** Tất cả thực phẩm không lọc: dùng cho dải thống kê toàn tủ và đếm theo loại. */
export function usePantryTotals() {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ['pantry-totals', spaceId], enabled: signedIn && !!spaceId, queryFn: () => fetchPantry(spaceId!, { locations: [], categoryIds: [], states: [] }, 'expiry') });
}

export function usePantryLots(filter: PantryFilter) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ['pantry-lots', spaceId, filter], enabled: signedIn && !!spaceId, queryFn: () => fetchLots(spaceId!, filter) });
}

export function useFoodLots(foodId: string | undefined, dimension: string | undefined) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  return useQuery({ queryKey: ['food-lots', spaceId, foodId, dimension], enabled: !!spaceId && !!foodId && !!dimension, queryFn: () => fetchFoodLots(spaceId!, foodId!, dimension!) });
}

export function useExpiringLots() {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ['expiring-lots', spaceId], enabled: signedIn && !!spaceId, queryFn: () => fetchExpiringLots(spaceId!) });
}
