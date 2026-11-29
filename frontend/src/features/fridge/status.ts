import type { Tone } from '@/theme/colors';

export type StorageLocation = 'chill' | 'freezer' | 'crisper' | 'door' | 'pantry_shelf';
export type ExpiryState = '' | 'fresh' | 'expiring' | 'expired';
export type ItemStatus = 'to_buy' | 'assigned' | 'purchased' | 'stocked' | 'skipped';
export type ListStatus = 'draft' | 'shopping' | 'completed';

export const LOCATION_LABEL: Record<StorageLocation, string> = {
  chill: 'Ngăn mát',
  freezer: 'Ngăn đông',
  crisper: 'Ngăn rau củ',
  door: 'Cánh tủ',
  pantry_shelf: 'Kệ bếp',
};

export const LOCATIONS: StorageLocation[] = ['chill', 'freezer', 'crisper', 'door', 'pantry_shelf'];

export interface ChipSpec {
  label: string;
  tone: Tone;
}

/** Trạng thái hạn dùng của lô: luôn kèm chữ (NFR04). */
export function expiryChip(state: ExpiryState): ChipSpec {
  switch (state) {
    case 'expiring':
      return { label: 'Sắp hết hạn', tone: 'amber' };
    case 'expired':
      return { label: 'Đã hết hạn', tone: 'red' };
    default:
      return { label: 'Còn hạn', tone: 'green' };
  }
}

export function listStatusChip(status: ListStatus): ChipSpec {
  switch (status) {
    case 'draft':
      return { label: 'Đang lập', tone: 'gray' };
    case 'shopping':
      return { label: 'Đang mua', tone: 'green' };
    case 'completed':
      return { label: 'Hoàn tất', tone: 'gray' };
  }
}

export function itemStatusLabel(status: ItemStatus): string {
  switch (status) {
    case 'to_buy':
      return 'Cần mua';
    case 'assigned':
      return 'Đã phân công';
    case 'purchased':
      return 'Đã mua';
    case 'stocked':
      return 'Đã nhập tủ lạnh';
    case 'skipped':
      return 'Đã bỏ qua';
  }
}
