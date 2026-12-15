import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { useSpaceStore } from '@/state/space';

import { fetchList, fetchLists } from './shopping';

function useShoppingPages(status: 'active' | 'completed') {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSessionStore((s) => !!s.session);
  const query = useInfiniteQuery({
    queryKey: [status === 'active' ? 'shopping-lists' : 'shopping-history', spaceId],
    enabled: signedIn && !!spaceId,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => fetchLists(spaceId!, status, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor || undefined,
  });
  return { ...query, data: query.data?.pages.flatMap((page) => page.data.lists) };
}

export function useShoppingLists() {
  return useShoppingPages('active');
}

export function useShoppingHistory() {
  return useShoppingPages('completed');
}

export function useShoppingList(listId: string | undefined) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  return useQuery({ queryKey: ['shopping-list', spaceId, listId], enabled: !!spaceId && !!listId, queryFn: () => fetchList(spaceId!, listId!) });
}
