import type { AdminUnit, UnitDimension } from './admin';
import { msg02, validateName } from './catalog';

export const DIMENSIONS: { key: UnitDimension; label: string; base: string }[] = [
  { key: 'mass', label: 'Khối lượng', base: 'g' },
  { key: 'volume', label: 'Thể tích', base: 'ml' },
  { key: 'count', label: 'Số đếm', base: 'cái' },
];

export function dimensionLabel(d: UnitDimension): string {
  return DIMENSIONS.find((x) => x.key === d)?.label ?? d;
}

/** Nhóm theo đại lượng; trong nhóm đơn vị cơ sở đứng đầu rồi theo hệ số tăng dần. */
export function groupUnits(units: AdminUnit[]): { dimension: UnitDimension; label: string; units: AdminUnit[] }[] {
  return DIMENSIONS.map((d) => ({
    dimension: d.key,
    label: d.label,
    units: units
      .filter((u) => u.dimension === d.key)
      .sort((a, b) => Number(b.is_base) - Number(a.is_base) || a.factor_to_base - b.factor_to_base || a.name.localeCompare(b.name, 'vi')),
  })).filter((g) => g.units.length > 0);
}

/** Hệ số hiển thị không dấu nghìn (để đọc lại đúng): 1000 · 0,001 · 0,0625. */
export function formatFactor(n: number): string {
  return String(Number(n.toFixed(4))).replace('.', ',');
}

export function baseUnitName(units: AdminUnit[], dimension: UnitDimension): string {
  return units.find((u) => u.dimension === dimension && u.is_base)?.name ?? DIMENSIONS.find((d) => d.key === dimension)?.base ?? '';
}

/** Dòng phụ: "Đơn vị cơ sở" hoặc "1 lạng = 100 g". */
export function unitSubtitle(unit: AdminUnit, units: AdminUnit[]): string {
  if (unit.is_base) return 'Đơn vị cơ sở';
  return `1 ${unit.name} = ${formatFactor(unit.factor_to_base)} ${baseUnitName(units, unit.dimension)}`;
}

/** "100", "0,5", "0.25" → chuỗi gửi API ("100", "0.5"); null nếu không dương hoặc quá 4 chữ số thập phân. */
export function parseFactor(input: string): string | null {
  const t = input.trim().replace(',', '.');
  if (!/^\d{1,9}(\.\d{1,4})?$/.test(t)) return null;
  return Number(t) > 0 ? String(Number(t)) : null;
}

export interface UnitErrors {
  name?: string;
  factor?: string;
}

/** B4: tên (bắt buộc, ≤ 100) và hệ số dương tối đa bốn chữ số thập phân (MSG01/MSG02). */
export function validateUnit(name: string, factor: string, isBase: boolean): UnitErrors {
  const errors: UnitErrors = {};
  const nameError = validateName('Tên đơn vị', name);
  if (nameError) errors.name = nameError;
  if (!isBase) {
    if (!factor.trim()) errors.factor = 'Vui lòng nhập đầy đủ các trường bắt buộc.';
    else if (!parseFactor(factor)) errors.factor = msg02('Hệ số quy đổi', 'số dương, tối đa bốn chữ số thập phân');
  }
  return errors;
}

/** B3a: sửa hệ số hoặc nhóm đại lượng của đơn vị đã có cần xác nhận lần hai. */
export function needsImpactConfirm(unit: AdminUnit, next: { dimension: UnitDimension; factor: string }): boolean {
  return unit.dimension !== next.dimension || String(unit.factor_to_base) !== next.factor;
}

export const IMPACT_CONFIRM = {
  title: 'Thay đổi quy đổi?',
  message: 'Thay đổi hệ số hoặc nhóm đại lượng của đơn vị đang được dùng sẽ ảnh hưởng tới phép quy đổi của lô thực phẩm, danh sách mua sắm và công thức. Bạn có chắc chắn muốn tiếp tục?',
} as const;
