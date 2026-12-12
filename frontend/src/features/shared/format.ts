const VN_OFFSET_MS = 7 * 3600 * 1000;

/** Chuỗi thập phân gửi API ("0.50") từ chữ người dùng nhập ("0,5"); null nếu không hợp lệ (số dương, tối đa 2 chữ số thập phân). */
export function parseQuantity(input: string): string | null {
  const raw = input.trim();
  // Dạng do formatQuantity sinh ra: "1.250" hay "1.250,5" (dấu chấm tách nghìn); ba chữ số sau dấu chấm không thể là phần thập phân (tối đa hai chữ số).
  const t = /^[1-9]\d{0,2}(\.\d{3})+(,\d{1,2})?$/.test(raw) ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(',', '.');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  if (!(n > 0)) return null;
  return n.toFixed(2);
}

/** Hiển thị lượng theo kiểu Việt Nam: 0,5 · 1.250 · tối đa 2 chữ số thập phân. */
export function formatQuantity(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  const [int, frac] = rounded.toFixed(2).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const f = frac.replace(/0+$/, '');
  return f ? `${grouped},${f}` : grouped;
}

/** Tiền VND: 60.000 ₫. */
export function formatVnd(n: number): string {
  return `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ₫`;
}

/** Số nguyên VND từ chữ nhập ("25.000"); null nếu rỗng hoặc không hợp lệ. */
export function parseVnd(input: string): number | null {
  const t = input.replace(/[\s₫]/g, '');
  if (!/^(\d{1,12}|\d{1,3}(\.\d{3}){1,3})$/.test(t)) return null;
  const digits = t.replace(/\./g, '');
  return digits.length <= 12 ? Number(digits) : null;
}

/** Ngày hôm nay YYYY-MM-DD theo giờ Việt Nam. */
export function todayVn(now: number = Date.now()): string {
  return new Date(now + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/** Cộng ngày vào YYYY-MM-DD. */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Số ngày từ a đến b (b − a). */
export function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** YYYY-MM-DD → dd/MM/yyyy. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** dd/MM/yyyy → YYYY-MM-DD; null nếu không phải ngày có thật. */
export function parseDate(input: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(input.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}

/** Giờ:phút theo giờ máy từ thời điểm ISO. */
export function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** YYYY-MM-DD → dd/MM. */
export function formatDayMonth(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

/** Thời điểm ISO → dd/MM/yyyy theo giờ Việt Nam (không phụ thuộc múi giờ máy). */
export function formatDateVn(iso: string): string {
  return formatDate(new Date(Date.parse(iso) + VN_OFFSET_MS).toISOString().slice(0, 10));
}

/** Thời điểm ISO → dd/MM/yyyy HH:mm theo giờ Việt Nam. */
export function formatDateTimeVn(iso: string): string {
  const shifted = new Date(Date.parse(iso) + VN_OFFSET_MS).toISOString();
  return `${formatDate(shifted.slice(0, 10))} ${shifted.slice(11, 16)}`;
}
