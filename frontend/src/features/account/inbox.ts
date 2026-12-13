import type { Schemas } from '@/api';

type Notification = Schemas['Notification'];

export const AI_READY_TITLE = 'Gợi ý món ăn đã sẵn sàng';
export const REPORT_READY_TITLE = 'Báo cáo đã sẵn sàng';

export type InboxKind = 'expiry' | 'report' | 'assignment' | 'other';
export type InboxRoute = '/expiring' | '/statistics' | '/shopping';

export interface InboxSection {
  key: string;
  label: string;
  items: Notification[];
}

const pad = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Loại hiển thị: thông báo xuất báo cáo là loại `activity` nên nhận biết bằng tiêu đề backend. */
export function inboxKind(n: Pick<Notification, 'type' | 'title'>): InboxKind {
  if (n.type === 'expiry') return 'expiry';
  if (n.type === 'assignment') return 'assignment';
  if (n.type === 'activity' && n.title === REPORT_READY_TITLE) return 'report';
  return 'other';
}

/** Màn đích khi chạm thông báo; null nếu chỉ đánh dấu đã đọc. */
export function inboxRoute(n: Pick<Notification, 'type' | 'title'>): InboxRoute | null {
  switch (inboxKind(n)) {
    case 'expiry': return '/expiring';
    case 'report': return '/statistics';
    case 'assignment': return '/shopping';
    default: return null;
  }
}

export function formatTime(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function dayLabel(value: string, now: Date): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  if (dayKey(d) === dayKey(now)) return 'Hôm nay';
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dayKey(d) === dayKey(yesterday)) return 'Hôm qua';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Nhóm theo ngày, giữ thứ tự backend (mới nhất trước). */
export function groupByDay(items: Notification[], now: Date = new Date()): InboxSection[] {
  const sections: InboxSection[] = [];
  for (const item of items) {
    const label = dayLabel(item.createdAt, now);
    const last = sections[sections.length - 1];
    if (last && last.label === label) last.items.push(item);
    else sections.push({ key: `${label}-${item.id}`, label, items: [item] });
  }
  return sections;
}
