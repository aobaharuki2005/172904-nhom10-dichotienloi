import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { getSettings } from '@/features/account/account';
import { useSpaceStore } from '@/state/space';

import { fetchSearchPage, hasCriteria, mergePages, normalizeQuery, type SearchFilter } from './search';

/** Tìm kiếm Q01 theo từ khóa và bộ lọc; trang kế tiếp theo con trỏ. Khóa riêng, không đụng danh bạ thực phẩm. */
export function useSearch(q: string, filter: SearchFilter) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSessionStore((s) => !!s.session);
  const term = normalizeQuery(q);
  const query = useInfiniteQuery({
    queryKey: ['search', spaceId, term, filter],
    enabled: signedIn && !!spaceId && hasCriteria(term, filter),
    placeholderData: keepPreviousData,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => fetchSearchPage(spaceId!, term, filter, pageParam),
    getNextPageParam: (last) => last.nextCursor,
  });
  const pages = query.data?.pages ?? [];
  return { ...query, items: mergePages(pages), counts: pages[0]?.counts, filterFacets: pages[0]?.filterFacets };
}

/** Ngưỡng nhắc N của người dùng (BR12) để suy ra trạng thái của lô trong kết quả. */
export function useReminderThreshold(): number {
  const signedIn = useSessionStore((s) => !!s.session);
  const settings = useQuery({ queryKey: ['settings'], enabled: signedIn, queryFn: getSettings });
  return settings.data?.reminderDays ?? settings.data?.defaultReminderDays ?? 3;
}
