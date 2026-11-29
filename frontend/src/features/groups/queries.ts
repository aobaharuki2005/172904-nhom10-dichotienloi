import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { useSpaces } from '@/features/home/queries';

import { getInvite, getSpaceDetail } from './groups';

/** Nhóm gia đình duy nhất của người dùng (BR04), nếu có. */
export function useFamilySpace() {
  const spaces = useSpaces();
  return { ...spaces, family: spaces.data?.find((s) => s.kind === 'family') };
}

export function useSpaceDetail(spaceId?: string) {
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({ queryKey: ['space', spaceId], enabled: signedIn && !!spaceId, queryFn: () => getSpaceDetail(spaceId!) });
}

export function useInviteState(spaceId?: string, enabled = true) {
  return useQuery({ queryKey: ['invite', spaceId], enabled: enabled && !!spaceId, queryFn: () => getInvite(spaceId!) });
}
