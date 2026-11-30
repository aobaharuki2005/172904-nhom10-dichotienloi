import { api, type Schemas } from '@/api';
import type { Catalog } from '@/features/catalog/queries';
import { diffDays, formatDate, formatDayMonth, formatQuantity } from '@/features/shared/format';

import { expiryChip, type ChipSpec, type ExpiryState, type StorageLocation } from './status';

export type PantryGroup = Schemas['PantryGroup'];
export type Lot = Schemas['Lot'];
export type LotDetail = Schemas['LotDetail'];

export type SortKey = 'expiry' | 'name' | 'intake';
export const SORT_LABEL: Record<SortKey, string> = { expiry: 'Hạn gần nhất', name: 'Tên A → Z', intake: 'Ngày nhập mới nhất' };
export const SORT_HINT: Partial<Record<SortKey, string>> = { expiry: 'Mặc định · hạn sớm nhất lên đầu' };

export interface PantryFilter {
  locations: StorageLocation[];
  categoryIds: string[];
  states: Exclude<ExpiryState, ''>[];
}

export const EMPTY_FILTER: PantryFilter = { locations: [], categoryIds: [], states: [] };

export const FRIDGE_MSG = {
  emptyTitle: 'Tủ lạnh đang trống',
  emptyBody: 'Thêm thực phẩm hoặc cất hàng vừa mua để bắt đầu theo dõi hạn dùng.',
  filterEmpty: 'Không có thực phẩm nào khớp bộ lọc.',
} as const;

export function filterCount(f: PantryFilter): number {
  return f.locations.length + f.categoryIds.length + f.states.length;
}

export function filterQuery(f: PantryFilter) {
  return {
    ...(f.locations.length ? { location: f.locations } : {}),
    ...(f.categoryIds.length ? { categoryId: f.categoryIds } : {}),
    ...(f.states.length ? { expiryState: f.states } : {}),
  };
}

export interface Facets {
  location: Record<string, number>;
  expiryState: Record<string, number>;
  categoryId: Record<string, number>;
}

/** Danh sách thực phẩm gộp theo tên (P01 summary): trả tối đa 100 nhóm, đủ cho một tủ gia đình. */
export async function fetchPantry(spaceId: string, filter: PantryFilter, sort: SortKey): Promise<{ groups: PantryGroup[]; facets: Facets }> {
  const r = await api.get<{ groups: PantryGroup[]; facets: Facets }>(`/spaces/${spaceId}/lots/summary`, { ...filterQuery(filter), sort, limit: 100 });
  return { groups: r.data.groups, facets: r.data.facets };
}

/** Các lô khớp bộ lọc (P01): dùng để biết đơn vị nhập của từng thực phẩm khi hiển thị lượng. */
export async function fetchLots(spaceId: string, filter: PantryFilter): Promise<Lot[]> {
  const r = await api.get<{ lots: Lot[] }>(`/spaces/${spaceId}/lots`, { ...filterQuery(filter), sort: 'expiry', limit: 100 });
  return r.data.lots;
}

/** Các lô của một thực phẩm, hạn sớm nhất trước (UC12 · A2). */
export async function fetchFoodLots(spaceId: string, foodId: string, dimension: string): Promise<Lot[]> {
  const r = await api.get<{ lots: Lot[] }>(`/spaces/${spaceId}/lots`, { foodId, dimension, sort: 'expiry', limit: 100 });
  return r.data.lots;
}

/** Lô sắp hoặc đã hết hạn (P07, UC12 · B). */
export async function fetchExpiringLots(spaceId: string): Promise<{ lots: Lot[]; facets: Facets }> {
  const r = await api.get<{ lots: Lot[]; facets: Facets }>(`/spaces/${spaceId}/lots/expiring`, { sort: 'expiry', limit: 100 });
  return { lots: r.data.lots, facets: r.data.facets };
}

/** Dải thống kê nhanh theo lô (chỉ xem), tính từ facets: tổng lô, sắp hết hạn, đã hết hạn. */
export function pantryStats(facets: Pick<Facets, 'expiryState'> | undefined): { total: number; expiring: number; expired: number } {
  const e = facets?.expiryState ?? {};
  const expiring = e.expiring ?? 0;
  const expired = e.expired ?? 0;
  return { total: Object.values(e).reduce((a, b) => a + b, 0), expiring, expired };
}

/** Số ngày từ hôm nay tới ngày hết hạn (âm là đã quá hạn). */
export function daysLeft(expiresOn: string, today: string): number {
  return diffDays(today, expiresOn);
}

/** "còn 3 ngày", "hết hạn hôm nay", "quá hạn 1 ngày". */
export function expiryPhrase(days: number): string {
  if (days < 0) return `quá hạn ${-days} ngày`;
  if (days === 0) return 'hết hạn hôm nay';
  return `còn ${days} ngày`;
}

/** Dòng phụ của nhóm thực phẩm: "HSD 07/12 · quá hạn 1 ngày" hoặc "2 lô · HSD gần nhất 09/12 · còn 1 ngày". */
export function groupSubtitle(g: Pick<PantryGroup, 'lotCount' | 'nearestExpiresOn'>, today: string): string {
  const phrase = expiryPhrase(daysLeft(g.nearestExpiresOn, today));
  const date = formatDayMonth(g.nearestExpiresOn);
  return g.lotCount > 1 ? `${g.lotCount} lô · HSD gần nhất ${date} · ${phrase}` : `HSD ${date} · ${phrase}`;
}

/** Dòng phụ của một lô ở màn Sắp hết hạn: "Lô HSD 09/12 · còn 1 ngày". */
export function lotSubtitle(l: Pick<Lot, 'expiresOn'>, today: string, grouped = true): string {
  const phrase = expiryPhrase(daysLeft(l.expiresOn, today));
  return `${grouped ? 'Lô ' : ''}HSD ${formatDayMonth(l.expiresOn)} · ${phrase}`;
}

export function chipFor(state: ExpiryState): ChipSpec {
  return expiryChip(state);
}

/** Đơn vị hiển thị của từng thực phẩm: đơn vị của lô đầu tiên (hạn sớm nhất) cùng nhóm đại lượng. */
export function unitHints(lots: Pick<Lot, 'foodId' | 'dimension' | 'unitId'>[]): Record<string, string> {
  const hints: Record<string, string> = {};
  for (const l of lots) {
    const key = `${l.foodId}:${l.dimension}`;
    if (!hints[key]) hints[key] = l.unitId;
  }
  return hints;
}

const BASE_UNIT: Record<string, string> = { mass: 'g', volume: 'ml', count: 'cái' };

/** Lượng của nhóm theo đơn vị nhập (baseQuantity tính theo g/ml/cái): "1 kg", "500 g", "2 bìa". */
export function formatGroupQuantity(g: Pick<PantryGroup, 'foodId' | 'dimension' | 'baseQuantity'>, hints: Record<string, string>, catalog: Catalog | undefined): string {
  const unit = catalog?.units.find((u) => u.id === hints[`${g.foodId}:${g.dimension}`]);
  if (!unit || !(unit.factorToBase > 0)) return `${formatQuantity(g.baseQuantity)} ${BASE_UNIT[g.dimension] ?? ''}`.trim();
  return `${formatQuantity(g.baseQuantity / unit.factorToBase)} ${unit.name}`;
}

/** Lượng còn lại của một lô theo đơn vị của lô. */
export function formatLotQuantity(l: Pick<Lot, 'remainingQuantity' | 'unitId'>, catalog: Catalog | undefined): string {
  const name = catalog?.units.find((u) => u.id === l.unitId)?.name ?? '';
  return `${formatQuantity(l.remainingQuantity)} ${name}`.trim();
}

export function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}

/** Màu chữ cái đầu: theo trạng thái hạn dùng, cùng tông với chip. */
export function stateTone(state: ExpiryState): ChipSpec['tone'] {
  return expiryChip(state).tone;
}

export function formatLotDate(iso: string): string {
  return formatDate(iso);
}

/** Tổng lượng còn lại của các lô theo đơn vị của lô đầu tiên: "1 kg". */
export function formatLotsTotal(lots: Pick<Lot, 'remainingQuantity' | 'unitId'>[], catalog: Catalog | undefined): string {
  if (!lots.length) return '';
  const first = catalog?.units.find((u) => u.id === lots[0].unitId);
  if (!first || !(first.factorToBase > 0)) return formatLotQuantity({ remainingQuantity: lots.reduce((a, l) => a + l.remainingQuantity, 0), unitId: lots[0].unitId }, catalog);
  const base = lots.reduce((sum, l) => sum + l.remainingQuantity * (catalog?.units.find((u) => u.id === l.unitId)?.factorToBase ?? first.factorToBase), 0);
  return `${formatQuantity(base / first.factorToBase)} ${first.name}`;
}
