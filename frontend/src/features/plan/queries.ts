import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { useSpaceStore } from '@/state/space';

import { fetchMeals } from './plan';

/** Các món trong khoảng ngày của không gian đang chọn (M01). */
export function useMeals(from: string, to: string) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({ queryKey: ['meals', spaceId, from, to], enabled: signedIn && !!spaceId, queryFn: () => fetchMeals(spaceId!, from, to) });
}

/** Làm mới lịch và các danh sách mua sắm sau thao tác ghi (tạo danh sách từ lịch đổi cả danh sách mua sắm). */
export function useInvalidatePlan() {
  const client = useQueryClient();
  return () => Promise.all([['meals'], ['shopping-lists'], ['shopping-list']].map((queryKey) => client.invalidateQueries({ queryKey })));
}
