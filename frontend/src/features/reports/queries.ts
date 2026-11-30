import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { useSpaceStore } from '@/state/space';

import { fetchReport, type ReportParams, type ReportType } from './reports';

/** Báo cáo (B01–B03) của không gian đang chọn; khóa bắt đầu bằng `['report']` để làm mới sau khi tủ lạnh đổi. */
export function useReport(type: ReportType, params: ReportParams, enabled = true) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({
    queryKey: ['report', spaceId, type, params.from, params.to, params.groupBy, params.categoryId ?? null],
    enabled: enabled && signedIn && !!spaceId,
    staleTime: 30 * 1000,
    retry: false,
    queryFn: () => fetchReport(spaceId!, type, params),
  });
}
