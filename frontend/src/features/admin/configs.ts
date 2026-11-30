import { isApiError } from '@/api';
import { formatQuantity } from '@/features/shared/format';
import { GENERIC_ERROR, MSG33 } from '@/features/shared/messages';

import type { ConfigKey, ConfigMap, ConfigValue } from './admin';

type Weights = { r: number; e: number; f: number };
type Kind = 'int' | 'time' | 'decimal' | 'weights';

export interface ConfigDef {
  key: ConfigKey;
  title: string;
  kind: Kind;
  min?: number;
  max?: number;
  /** Đơn vị hiển thị sau giá trị ("ngày", "giờ", "phút"). */
  unit?: string;
  /** Miền hợp lệ ở danh sách và tiêu đề phụ của sheet. */
  domain: string;
  /** Miền dùng trong MSG27. */
  msgDomain: string;
  /** Chức năng chịu ảnh hưởng. */
  affects: string;
}

/** Mười tham số theo thứ tự hi-fi UC25 · 01 và bảng "Các tham số cấu hình hệ thống" (miền khớp OpenAPI `ConfigInput`). */
export const CONFIG_DEFS: ConfigDef[] = [
  { key: 'reminder.defaultDays', title: 'Ngưỡng nhắc mặc định N', kind: 'int', min: 1, max: 7, unit: 'ngày', domain: '1–7 ngày', msgDomain: '1–7 ngày', affects: 'UC04, UC14' },
  { key: 'reminder.runAt', title: 'Khung giờ chạy nhắc nhở', kind: 'time', domain: '05:00–21:00', msgDomain: '05:00–21:00', affects: 'UC14' },
  { key: 'group.maxMembers', title: 'Số thành viên tối đa mỗi nhóm', kind: 'int', min: 2, max: 30, domain: '2–30', msgDomain: '2–30', affects: 'UC06' },
  { key: 'invite.ttlHours', title: 'Thời hạn mã mời', kind: 'int', min: 1, max: 168, unit: 'giờ', domain: '1–168 giờ', msgDomain: '1–168 giờ', affects: 'UC06' },
  { key: 'otp.ttlMinutes', title: 'Thời hạn mã OTP', kind: 'int', min: 2, max: 15, unit: 'phút', domain: '2–15 phút', msgDomain: '2–15 phút', affects: 'UC01' },
  { key: 'suggest.theta', title: 'Ngưỡng đáp ứng tối thiểu θ', kind: 'decimal', min: 0.3, max: 1, domain: '0,3–1,0', msgDomain: '0,3–1,0', affects: 'UC18' },
  { key: 'suggest.weights', title: 'Trọng số R, E, F', kind: 'weights', domain: 'Mỗi trọng số 0–1, tổng bằng 1', msgDomain: '0–1 và có tổng bằng 1', affects: 'UC18' },
  { key: 'suggest.maxResults', title: 'Số món gợi ý tối đa', kind: 'int', min: 3, max: 30, domain: '3–30', msgDomain: '3–30', affects: 'UC18' },
  { key: 'mealplan.horizonDays', title: 'Khoảng lập kế hoạch tối đa', kind: 'int', min: 7, max: 60, unit: 'ngày', domain: '7–60 ngày', msgDomain: '7–60 ngày', affects: 'UC17' },
  { key: 'reminder.maxLotsPerNotice', title: 'Số lô tối đa trong thông báo tổng hợp', kind: 'int', min: 1, max: 10, domain: '1–10', msgDomain: '1–10', affects: 'UC14' },
];

export const WEIGHT_FIELDS = ['Trọng số R', 'Trọng số E', 'Trọng số F'] as const;

/** Dòng mô tả ở danh sách: "1–7 ngày · UC04, UC14". */
export function configHint(def: ConfigDef): string {
  return `${def.domain} · ${def.affects}`;
}

/** MSG27 nguyên văn Phụ lục C. */
export function msg27(def: ConfigDef): string {
  return `Giá trị của ${def.title} phải nằm trong khoảng ${def.msgDomain}.`;
}

const asNumber = (v: ConfigValue | undefined): number => (typeof v === 'number' ? v : Number(v));

/** Giá trị đang áp dụng dạng chữ: "3 ngày", "08:00", "0,6; 0,3; 0,1". */
export function displayValue(def: ConfigDef, value: ConfigValue | undefined): string {
  if (value === undefined) return '–';
  if (def.kind === 'weights') {
    const w = value as Weights;
    return [w.r, w.e, w.f].map((n) => formatQuantity(n)).join('; ');
  }
  if (def.kind === 'time') return String(value);
  const text = def.kind === 'decimal' ? formatQuantity(asNumber(value)) : String(asNumber(value));
  return def.unit ? `${text} ${def.unit}` : text;
}

/** Chữ điền sẵn vào ô nhập (một ô, hoặc ba ô cho trọng số). */
export function initialInputs(def: ConfigDef, value: ConfigValue | undefined): string[] {
  if (def.kind === 'weights') {
    const w = (value as Weights | undefined) ?? { r: 0, e: 0, f: 0 };
    return [w.r, w.e, w.f].map((n) => formatQuantity(n));
  }
  if (value === undefined) return [''];
  return [def.kind === 'decimal' ? formatQuantity(asNumber(value)) : String(value)];
}

const TIME_RE = /^(?:0[5-9]|1[0-9]|20):[0-5][0-9]$|^21:00$/;

/** "0,35" → 0.35 (tối đa 2 chữ số thập phân); null nếu không hợp lệ. */
function parseDecimal(input: string): number | null {
  const t = input.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}

export type ConfigParse = { ok: true; value: ConfigValue } | { ok: false; error: string };

/** Kiểm tra miền trước khi gọi API; sai thì trả MSG27 (không gọi D09). */
export function parseInputs(def: ConfigDef, inputs: string[]): ConfigParse {
  const fail: ConfigParse = { ok: false, error: msg27(def) };
  if (def.kind === 'time') {
    const t = (inputs[0] ?? '').trim();
    return TIME_RE.test(t) ? { ok: true, value: t } : fail;
  }
  if (def.kind === 'int') {
    const t = (inputs[0] ?? '').trim();
    if (!/^\d{1,4}$/.test(t)) return fail;
    const n = Number(t);
    return n >= def.min! && n <= def.max! ? { ok: true, value: n } : fail;
  }
  if (def.kind === 'decimal') {
    const n = parseDecimal(inputs[0] ?? '');
    return n !== null && n >= def.min! && n <= def.max! ? { ok: true, value: n } : fail;
  }
  const parts = inputs.map(parseDecimal);
  if (parts.length !== 3 || parts.some((n) => n === null || n < 0 || n > 1)) return fail;
  const [r, e, f] = parts as number[];
  return Math.round((r + e + f) * 100) === 100 ? { ok: true, value: { r, e, f } } : fail;
}

export function sameValue(def: ConfigDef, a: ConfigValue | undefined, b: ConfigValue): boolean {
  if (def.kind === 'weights') {
    const x = a as Weights | undefined;
    const y = b as Weights;
    return !!x && x.r === y.r && x.e === y.e && x.f === y.f;
  }
  return a !== undefined && String(a) === String(b);
}

/** Dòng tóm tắt dưới ô nhập: "Thay đổi: 10 → 12. Có hiệu lực cho lần xử lý kế tiếp." */
export function changeSummary(def: ConfigDef, current: ConfigValue | undefined, next: ConfigValue): string {
  if (sameValue(def, current, next)) return 'Chưa có thay đổi.';
  return `Thay đổi: ${displayValue(def, current)} → ${displayValue(def, next)}. Có hiệu lực cho lần xử lý kế tiếp.`;
}

/** Khi D09 lỗi: 400 = MSG27 của tham số, mất kết nối = MSG33. */
export function configSaveError(def: ConfigDef, e: unknown): string {
  if (isApiError(e)) {
    if (e.isOffline) return MSG33;
    if (e.status === 400) return msg27(def);
  }
  return GENERIC_ERROR;
}

export function currentValue(map: ConfigMap | undefined, def: ConfigDef): ConfigValue | undefined {
  return map?.[def.key];
}
