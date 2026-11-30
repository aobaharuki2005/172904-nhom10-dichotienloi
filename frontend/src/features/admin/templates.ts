import type { Tone } from '@/theme/colors';

import type { AdminFood, AdminTemplate, AdminUnit, TemplateInput } from './admin';
import { draftToInput, recipeToDraft, type RecipeDraft } from '@/features/recipes/recipes';

export type TemplateStatus = 'draft' | 'published' | 'hidden';

export const TEMPLATE_STATUSES: { key: TemplateStatus; label: string }[] = [
  { key: 'draft', label: 'Nháp' },
  { key: 'published', label: 'Công bố' },
  { key: 'hidden', label: 'Đã ẩn' },
];

export function templateChip(status: TemplateStatus): { label: string; tone: Tone } {
  if (status === 'published') return { label: 'Công bố', tone: 'green' };
  if (status === 'hidden') return { label: 'Đã ẩn', tone: 'amber' };
  return { label: 'Nháp', tone: 'gray' };
}

/** "Canh chua · 2 khẩu phần · 30 phút · 5 nguyên liệu". */
export function templateSubtitle(t: Pick<AdminTemplate, 'servings' | 'cookMinutes' | 'ingredients'>): string {
  const parts = [`${t.servings} khẩu phần`, t.cookMinutes ? `${t.cookMinutes} phút` : undefined, `${t.ingredients.length} nguyên liệu`];
  return parts.filter(Boolean).join(' · ');
}

export function templateCounts(list: Pick<AdminTemplate, 'status'>[]): { published: number; draft: number; hidden: number } {
  return {
    published: list.filter((t) => t.status === 'published').length,
    draft: list.filter((t) => t.status === 'draft').length,
    hidden: list.filter((t) => t.status === 'hidden').length,
  };
}

/** BR17 + công thức mẫu chỉ tham chiếu thực phẩm dùng chung: nguyên liệu phải là thực phẩm dùng chung đang dùng. */
export function templateFoodOptions(foods: AdminFood[], q: string): AdminFood[] {
  const term = q.trim().toLocaleLowerCase('vi');
  return foods
    .filter((f) => f.scope === 'global' && f.status === 'active' && (!term || f.name.toLocaleLowerCase('vi').includes(term)))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

/** Đơn vị cùng nhóm đại lượng với đơn vị đã chọn (chỉ đơn vị đang dùng, kèm đơn vị hiện tại). */
export function unitOptionsFor(units: AdminUnit[], unitId: string | null): AdminUnit[] {
  const current = units.find((u) => u.id === unitId);
  if (!current) return [];
  return units.filter((u) => u.dimension === current.dimension && (u.active || u.id === unitId));
}

export function templateToDraft(t: AdminTemplate, foods: AdminFood[]): RecipeDraft {
  return recipeToDraft(t as never, Object.fromEntries(foods.map((f) => [f.id, f.name])));
}

/** Thân POST/PUT công thức mẫu = thân công thức (UC15) kèm trạng thái. */
export function templateBody(draft: RecipeDraft, status: TemplateStatus): TemplateInput {
  return { ...(draftToInput(draft) as TemplateInput), status };
}
