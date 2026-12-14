import { useQuery } from '@tanstack/react-query';

import { api, useSessionStore, type Schemas } from '@/api';
import { useSpaceStore } from '@/state/space';

export function useProfile() {
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({
    queryKey: ['me'],
    enabled: signedIn,
    queryFn: async () => (await api.get<Schemas['Profile']>('/me')).data,
  });
}

export function useSpaces() {
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({
    queryKey: ['spaces'],
    enabled: signedIn,
    queryFn: async () => (await api.get<{ items: Schemas['SpaceBrief'][] }>('/spaces')).data.items,
  });
}

export function useActiveSpace() {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const spaces = useSpaces();
  return { spaceId, space: spaces.data?.find((s) => s.id === spaceId), spaces: spaces.data ?? [] };
}

export function useUnreadCount() {
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({
    queryKey: ['notifications', 'unread'],
    enabled: signedIn,
    queryFn: async () => {
      const r = await api.get<{ items: Schemas['Notification'][] }>('/me/notifications', { limit: 50 });
      return r.data.items.filter((n) => n.readAt === null).length;
    },
  });
}

export interface ExpirySummary {
  expiring: number;
  expired: number;
  names: string[];
  expiredNames: string[];
  previewLots: Schemas['Lot'][];
}

/** Thẻ "Sắp hết hạn" của Trang chủ: số lô theo trạng thái (facets) và tên thực phẩm gần hạn nhất. */
export function useExpirySummary() {
  const spaceId = useSpaceStore((s) => s.spaceId);
  return useQuery({
    queryKey: ['expiring', spaceId],
    enabled: !!spaceId,
    queryFn: async (): Promise<ExpirySummary> => {
      const r = await api.get<{
        lots: Schemas['Lot'][];
        facets: { expiryState: Record<string, number> };
      }>(`/spaces/${spaceId}/lots/expiring`, { sort: 'expiry', limit: 20 });
      const uniq = (state: string) => [...new Set(r.data.lots.filter((l) => l.expiryState === state).map((l) => l.name))];
      const seen = new Set<string>();
      const previewLots = r.data.lots.filter((lot) => {
        if (seen.has(lot.foodId)) return false;
        seen.add(lot.foodId);
        return true;
      }).slice(0, 2);
      return {
        expiring: r.data.facets.expiryState.expiring ?? 0,
        expired: r.data.facets.expiryState.expired ?? 0,
        names: uniq('expiring'),
        expiredNames: uniq('expired'),
        previewLots,
      };
    },
  });
}
