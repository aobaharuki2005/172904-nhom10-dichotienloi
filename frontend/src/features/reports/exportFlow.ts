import { newIdempotencyKey } from '@/api';
import { failureKind, MSG33 } from '@/features/shared/messages';

import { downloadToCache, removeFile, shareFile } from './exportFiles';
import { EXPORT_MSG, exportFileName, pollExport, requestExport, type DateRange, type ExportFormat, type GroupBy, type ReportType } from './reports';

export type ExportOutcome =
  | { kind: 'shared' }
  | { kind: 'failed'; message: string }
  | { kind: 'offline'; message: string }
  | { kind: 'timeout'; message: string }
  | { kind: 'aborted' };

export interface ExportRequest {
  spaceId: string;
  type: ReportType;
  range: DateRange;
  groupBy?: GroupBy;
  format: ExportFormat;
  /** Khóa idempotency; "Thử lại" phải truyền khóa mới. */
  key?: string;
  signal?: { aborted: boolean };
}

export interface ExportDeps {
  download: typeof downloadToCache;
  share: typeof shareFile;
  remove: typeof removeFile;
}

const defaultDeps: ExportDeps = { download: downloadToCache, share: shareFile, remove: removeFile };

/** UC22: gửi B04, thăm dò B05, tải tệp về bộ nhớ tạm, mở bảng chia sẻ rồi xóa tệp tạm (kể cả khi người dùng đóng bảng chia sẻ không lưu, E03). */
export async function runExport(req: ExportRequest, deps: ExportDeps = defaultDeps): Promise<ExportOutcome> {
  let localUri: string | null = null;
  try {
    const job = await requestExport(req.spaceId, { reportType: req.type, from: req.range.from, to: req.range.to, format: req.format, ...(req.groupBy ? { groupBy: req.groupBy } : {}) }, req.key ?? newIdempotencyKey());
    const polled = await pollExport(req.spaceId, job.exportId, { signal: req.signal });
    if (polled.outcome === 'aborted') return { kind: 'aborted' };
    if (polled.outcome === 'timeout') return { kind: 'timeout', message: EXPORT_MSG.timeout };
    if (polled.outcome === 'failed' || !polled.job?.downloadUrl) return { kind: 'failed', message: EXPORT_MSG.failed };
    if (req.signal?.aborted) return { kind: 'aborted' };
    localUri = await deps.download(polled.job.downloadUrl, exportFileName(req.type, req.range, req.format));
    if (req.signal?.aborted) return { kind: 'aborted' };
    await deps.share(localUri, req.format);
    return { kind: 'shared' };
  } catch (e) {
    if (failureKind(e) === 'offline') return { kind: 'offline', message: MSG33 };
    return { kind: 'failed', message: EXPORT_MSG.failed };
  } finally {
    if (localUri) deps.remove(localUri);
  }
}
