import { api, newIdempotencyKey } from '@/api';
import { addDays, diffDays, formatDate, formatDayMonth, formatQuantity, formatVnd, parseDate, todayVn } from '@/features/shared/format';

export type ReportType = 'spending' | 'consumption' | 'waste';
export type GroupBy = 'day' | 'week' | 'month';
export type Dimension = 'mass' | 'volume' | 'count';
export type Quantities = Partial<Record<Dimension, number>>;

export interface ReportSummary {
  from: string;
  to: string;
  totalCost: number;
  quantities: Quantities;
  lots: number;
  unpricedLots: number;
  cookedMeals: number;
  /** Tỷ lệ 0–1: số lô bị bỏ / số lô nhập tủ trong kỳ. */
  wasteRate: number;
}

export interface ReportPoint {
  period: string;
  totalCost: number;
  quantities: Quantities;
}

export interface ReportFood {
  foodId: string;
  name: string;
  dimension: Dimension;
  quantity: number;
  totalCost: number;
}

export interface ReportCategory {
  categoryId: string;
  name: string;
  totalCost: number;
  quantities: Quantities;
}

export interface Report extends ReportSummary {
  type: ReportType;
  groupBy: GroupBy;
  empty: boolean;
  previous: ReportSummary;
  change: Omit<ReportSummary, 'from' | 'to'>;
  categories: ReportCategory[] | null;
  series: ReportPoint[];
  topFoods: ReportFood[];
  reasons: { reason: string; lots: number; totalCost: number }[];
}

export interface ReportParams {
  from: string;
  to: string;
  groupBy: GroupBy;
  categoryId?: string;
}

export const REPORT_MSG = {
  /** MSG25 */
  range: 'Khoảng thời gian không hợp lệ. Vui lòng chọn tối đa 12 tháng.',
  /** MSG26 */
  empty: 'Chưa có dữ liệu trong khoảng thời gian đã chọn.',
  /** Chữ giao diện (UC21 · E03b). */
  noWasteTitle: 'Tuyệt vời!',
  noWaste: 'Gia đình chưa bỏ đi thực phẩm nào trong khoảng thời gian này.',
  noWastePersonal: 'Bạn chưa bỏ đi thực phẩm nào trong khoảng thời gian này.',
  unpricedFootnote: (n: number) => `${n} lô thiếu đơn giá – chỉ tính vào số lượng, không cộng vào giá trị (BR21).`,
} as const;

export async function fetchReport(spaceId: string, type: ReportType, p: ReportParams): Promise<Report> {
  const query: Record<string, string> = { from: p.from, to: p.to, groupBy: p.groupBy };
  if (p.categoryId) query.categoryId = p.categoryId;
  return (await api.get<Report>(`/spaces/${spaceId}/reports/${type}`, query)).data;
}

// ---- Khoảng thời gian ----

const MAX_BUCKETS = 62;

export type Preset = 'week' | 'month' | 'custom';
export interface DateRange {
  from: string;
  to: string;
}

/** Thứ Hai đầu tuần chứa `iso`. */
export function mondayOf(iso: string): string {
  const dow = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDays(iso, -((dow + 6) % 7));
}

/** Tuần này = thứ Hai–Chủ nhật; Tháng này = ngày 1 đến ngày cuối tháng (theo ngày hôm nay). */
export function presetRange(preset: 'week' | 'month', today: string = todayVn()): DateRange {
  if (preset === 'week') {
    const from = mondayOf(today);
    return { from, to: addDays(from, 6) };
  }
  const [y, m] = today.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

/** BR21: từ ≤ đến và tối đa 12 tháng (đúng cách backend tính: đến < từ + 12 tháng). */
export function isValidRange(from: string, to: string): boolean {
  if (!from || !to || to < from) return false;
  const [y, m, d] = from.split('-').map(Number);
  const limit = new Date(Date.UTC(y, m - 1 + 12, d)).toISOString().slice(0, 10);
  return to < limit;
}

/** Kiểm tra ô ngày dd/MM/yyyy của sheet tùy chọn: trả khoảng hợp lệ hoặc thông điệp lỗi (MSG25 / MSG02). */
export function parseCustomRange(fromText: string, toText: string): { range: DateRange } | { error: string } {
  const from = parseDate(fromText);
  const to = parseDate(toText);
  if (!from) return { error: 'Từ ngày không hợp lệ: nhập theo dd/MM/yyyy.' };
  if (!to) return { error: 'Đến ngày không hợp lệ: nhập theo dd/MM/yyyy.' };
  if (!isValidRange(from, to)) return { error: REPORT_MSG.range };
  return { range: { from, to } };
}

/** "01/12 – 31/12/2025"; khác năm thì ghi đủ hai vế. */
export function rangeLabel(from: string, to: string): string {
  if (from.slice(0, 4) === to.slice(0, 4)) return `${formatDayMonth(from)} – ${formatDate(to)}`;
  return `${formatDate(from)} – ${formatDate(to)}`;
}

export function previousLabel(preset: Preset): string {
  return preset === 'week' ? 'tuần trước' : preset === 'month' ? 'tháng trước' : 'kỳ trước';
}

/** Nhóm theo mặc định cho biểu đồ theo khoảng: ngắn thì theo ngày/tuần, dài thì theo tháng. */
export function defaultGroupBy(type: ReportType, range: DateRange): GroupBy {
  const days = diffDays(range.from, range.to) + 1;
  if (days > 100) return 'month';
  if (type === 'consumption') return days <= 31 ? 'day' : 'week';
  return 'week';
}

/** Nhóm theo ngày chỉ dùng khi khoảng ≤ 62 ngày (đủ chỗ vẽ), dài hơn thì rơi về tuần. */
export function effectiveGroupBy(requested: GroupBy, range: DateRange): GroupBy {
  return requested === 'day' && diffDays(range.from, range.to) + 1 > MAX_BUCKETS ? 'week' : requested;
}

// ---- Chuỗi thời gian ----

export function periodStart(iso: string, groupBy: GroupBy): string {
  if (groupBy === 'week') return mondayOf(iso);
  if (groupBy === 'month') return `${iso.slice(0, 7)}-01`;
  return iso;
}

function nextPeriod(iso: string, groupBy: GroupBy): string {
  if (groupBy === 'week') return addDays(iso, 7);
  if (groupBy === 'day') return addDays(iso, 1);
  const [y, m] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
}

/** Nhãn trục x: ngày "08", tuần "08/12" (ngày đầu tuần), tháng "12/2025". */
export function periodLabel(iso: string, groupBy: GroupBy): string {
  if (groupBy === 'day') return iso.slice(8, 10);
  if (groupBy === 'week') return formatDayMonth(iso);
  return `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

export interface Bucket {
  period: string;
  label: string;
  totalCost: number;
  quantities: Quantities;
}

/** Điền các kỳ trống (giá trị 0) từ đầu đến cuối khoảng để trục x liên tục; tối đa 62 cột. */
export function fillSeries(series: ReportPoint[], groupBy: GroupBy, range: DateRange): Bucket[] {
  const byPeriod = new Map(series.map((s) => [s.period, s]));
  const out: Bucket[] = [];
  let cur = periodStart(range.from, groupBy);
  while (cur <= range.to && out.length < MAX_BUCKETS) {
    const hit = byPeriod.get(cur);
    out.push({ period: cur, label: periodLabel(cur, groupBy), totalCost: hit?.totalCost ?? 0, quantities: hit?.quantities ?? {} });
    cur = nextPeriod(cur, groupBy);
  }
  return out;
}

// ---- Định dạng ----

/** Lượng ở đơn vị cơ sở (g, ml, cái) → chữ dễ đọc: 2.500 g → "2,5 kg", 500 ml → "500 ml", 3 → "3 cái". */
export function formatBaseQuantity(dimension: Dimension, base: number): string {
  if (dimension === 'mass') return base >= 1000 ? `${formatQuantity(base / 1000)} kg` : `${formatQuantity(base)} g`;
  if (dimension === 'volume') return base >= 1000 ? `${formatQuantity(base / 1000)} l` : `${formatQuantity(base)} ml`;
  return `${formatQuantity(base)} cái`;
}

/** Tổng lượng theo từng nhóm đại lượng, không cộng chéo (BR16): "9 cái · 800 g". */
export function quantitiesText(q: Quantities): string {
  const parts = (['mass', 'volume', 'count'] as Dimension[]).filter((d) => (q[d] ?? 0) > 0).map((d) => formatBaseQuantity(d, q[d]!));
  return parts.join(' · ');
}

export function percentText(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

/** Số lô nhập tủ suy ra từ tỷ lệ (backend chỉ trả tỷ lệ); null khi tỷ lệ bằng 0. */
export function importedLots(lots: number, rate: number): number | null {
  return rate > 0 ? Math.round(lots / rate) : null;
}

/** "5/50 lô nhập tủ"; không suy ra được thì chỉ ghi "so với lô nhập tủ". */
export function wasteRateCaption(r: Pick<Report, 'lots' | 'wasteRate'>): string {
  const n = importedLots(r.lots, r.wasteRate);
  return n === null ? 'so với lô nhập tủ' : `${r.lots}/${n} lô nhập tủ`;
}

function signed(n: number, text: string): string {
  return n > 0 ? `+${text}` : n < 0 ? `−${text}` : text;
}

/** "+1 so với tháng trước", "không đổi so với tháng trước". */
export function countChangeText(delta: number, previous: string): string {
  return delta === 0 ? `không đổi so với ${previous}` : `${signed(delta, String(Math.abs(delta)))} so với ${previous}`;
}

/** Thay đổi giá trị tiền: phần trăm khi kỳ trước > 0, ngược lại số tiền tuyệt đối. */
export function costChangeText(current: number, previousTotal: number, previous: string): string {
  const delta = current - previousTotal;
  if (delta === 0) return `không đổi so với ${previous}`;
  if (previousTotal > 0) return `${signed(delta, `${Math.abs(Math.round((delta / previousTotal) * 100))}%`)} so với ${previous}`;
  return `${signed(delta, formatVnd(Math.abs(delta)))} so với ${previous}`;
}

/** Giá trị cột biểu đồ theo nghìn ₫ (làm tròn). */
export function thousands(vnd: number): number {
  return Math.round(vnd / 1000);
}

/** Trần "đẹp" cho trục y: 1, 2, 5 × 10^k. */
export function niceMax(max: number): number {
  if (!(max > 0)) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(max)));
  const f = max / exp;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp;
}

// ---- Lý do bỏ và cơ cấu ----

export const WASTE_REASONS = ['Hết hạn', 'Hỏng', 'Khác'] as const;
export type WasteReason = (typeof WASTE_REASONS)[number];

/** Gộp lý do tự do của backend về ba nhóm của app (lý do lạ → Khác), luôn đủ ba nhóm theo thứ tự cố định. */
export function reasonCounts(reasons: Report['reasons']): { reason: WasteReason; lots: number; totalCost: number }[] {
  const out = WASTE_REASONS.map((reason) => ({ reason, lots: 0, totalCost: 0 }));
  for (const r of reasons) {
    const slot = out.find((o) => o.reason === r.reason) ?? out[2];
    slot.lots += r.lots;
    slot.totalCost += r.totalCost;
  }
  return out;
}

export interface Share {
  key: string;
  name: string;
  value: number;
  percent: number;
}

/** Tỷ trọng theo loại: chi tiêu theo tiền; tiêu thụ theo khối lượng (không cộng chéo nhóm đại lượng, BR16). Loại bằng 0 bị bỏ; phần trăm làm tròn và tổng đúng 100. */
export function categoryShares(categories: Report['categories'], type: ReportType): Share[] {
  const raw = (categories ?? []).map((c) => ({ key: c.categoryId, name: c.name, value: type === 'spending' ? c.totalCost : c.quantities.mass ?? 0 })).filter((c) => c.value > 0);
  const total = raw.reduce((s, c) => s + c.value, 0);
  if (total === 0) return [];
  const shares = raw.map((c) => ({ ...c, percent: Math.round((c.value / total) * 100) })).sort((a, b) => b.value - a.value);
  const diff = 100 - shares.reduce((s, c) => s + c.percent, 0);
  shares[0].percent += diff;
  return shares;
}

/** Dòng "Bị bỏ nhiều nhất": lượng và tiền (lô thiếu giá = 0 ₫ nên ghi "chưa đủ thông tin giá"). */
export function wasteRowValue(f: ReportFood): string {
  const q = formatBaseQuantity(f.dimension, f.quantity);
  return f.totalCost > 0 ? `${q} · ${formatVnd(f.totalCost)}` : `${q} · chưa đủ thông tin giá`;
}

// ---- Xuất báo cáo (UC22) ----

export type ExportFormat = 'pdf' | 'csv';
export type ExportStatus = 'pending' | 'ready' | 'failed';

export interface ExportJob {
  exportId: string;
  status: ExportStatus;
  expiresAt: string;
  downloadUrl?: string;
  error?: string;
}

export const EXPORT_MSG = {
  /** Chữ giao diện (UC22 · E01). */
  failed: 'Không thể tạo tệp báo cáo. Vui lòng thử lại.',
  creating: (format: ExportFormat) => `Đang tạo tệp ${format.toUpperCase()}…`,
  timeout: 'Tạo tệp báo cáo mất nhiều thời gian hơn dự kiến. Báo cáo sẽ có trong hộp thư khi sẵn sàng.',
} as const;

const FILE_PREFIX: Record<ReportType, string> = { spending: 'chi-tieu', consumption: 'tieu-thu', waste: 'lang-phi' };

/** "lang-phi_2025-12-01_2025-12-31.pdf" */
export function exportFileName(type: ReportType, range: DateRange, format: ExportFormat): string {
  return `${FILE_PREFIX[type]}_${range.from}_${range.to}.${format}`;
}

export async function requestExport(spaceId: string, input: { reportType: ReportType; from: string; to: string; format: ExportFormat; groupBy?: GroupBy }, idempotencyKey: string = newIdempotencyKey()): Promise<ExportJob> {
  return (await api.request<ExportJob>({ method: 'POST', path: `/spaces/${spaceId}/reports/exports`, body: input, idempotencyKey })).data;
}

export async function fetchExport(spaceId: string, exportId: string): Promise<ExportJob> {
  return (await api.get<ExportJob>(`/spaces/${spaceId}/reports/exports/${exportId}`)).data;
}

export interface PollOptions {
  intervalMs?: number;
  timeoutMs?: number;
  signal?: { aborted: boolean };
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

/** Thăm dò B05 tới khi `ready`/`failed`; trả `timeout` khi quá hạn chờ, `aborted` khi người dùng rời màn. Lỗi mạng ném ra cho nơi gọi. */
export async function pollExport(spaceId: string, exportId: string, opts: PollOptions = {}): Promise<{ outcome: 'ready' | 'failed' | 'timeout' | 'aborted'; job?: ExportJob }> {
  const { intervalMs = 700, timeoutMs = 60_000, signal, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = Date.now } = opts;
  const deadline = now() + timeoutMs;
  for (;;) {
    if (signal?.aborted) return { outcome: 'aborted' };
    const job = await fetchExport(spaceId, exportId);
    if (job.status !== 'pending') return { outcome: job.status, job };
    if (now() >= deadline) return { outcome: 'timeout', job };
    await sleep(intervalMs);
  }
}
