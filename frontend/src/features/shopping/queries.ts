import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { useSpaceStore } from '@/state/space';

import { fetchHistory, fetchList, fetchLists } from './shopping';

export function useShoppingLists() {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({ queryKey: ['shopping-lists', spaceId], enabled: signedIn && !!spaceId, queryFn: () => fetchLists(spaceId!) });
}

export function useShoppingHistory() {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({ queryKey: ['shopping-history', spaceId], enabled: signedIn && !!spaceId, queryFn: () => fetchHistory(spaceId!) });
}

export function useShoppingList(listId: string | undefined) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  return useQuery({ queryKey: ['shopping-list', spaceId, listId], enabled: !!spaceId && !!listId, queryFn: () => fetchList(spaceId!, listId!) });
}
