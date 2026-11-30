import { useQuery } from '@tanstack/react-query';

import { api, useSessionStore, type Schemas } from '@/api';
import { fetchFoodDirectory } from '@/features/catalog/foods';

export type Catalog = Schemas['Catalog'];
export type CatalogUnit = Schemas['CatalogUnit'];
export type FoodHit = Schemas['SearchFood'];

/** Danh mục chung (loại thực phẩm, đơn vị đo, vị trí lưu trữ), ít đổi nên giữ cache lâu. */
export function useCatalog() {
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({
    queryKey: ['catalog'],
    enabled: signedIn,
    staleTime: 60 * 60 * 1000,
    queryFn: async () => (await api.get<Catalog>('/catalog')).data,
  });
}

export function unitName(catalog: Catalog | undefined, unitId: string): string {
  return catalog?.units.find((u) => u.id === unitId)?.name ?? '';
}

/** Đơn vị cùng nhóm đại lượng với đơn vị đã cho, để người dùng đổi đơn vị. */
export function unitsOfSameDimension(catalog: Catalog | undefined, unitId: string): CatalogUnit[] {
  const unit = catalog?.units.find((u) => u.id === unitId);
  return unit ? catalog!.units.filter((u) => u.dimension === unit.dimension) : [];
}

/** Gợi ý tên thực phẩm khi gõ (từ 2 ký tự). */
export function useFoodSuggest(spaceId: string | null, q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ['food-suggest', spaceId, term],
    enabled: !!spaceId && term.length >= 2,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const r = await api.get<{ items: Schemas['SearchFood'][] }>(`/spaces/${spaceId}/foods/suggest`, { q: term, limit: 10 });
      return r.data.items.filter((i) => i.type === 'food');
    },
  });
}

/** Danh bạ thực phẩm (id → tên) để hiện tên nguyên liệu công thức; làm mới khi có thực phẩm mới. */
export function useFoodDirectory(spaceId: string | null) {
  return useQuery({
    queryKey: ['food-directory', spaceId],
    enabled: !!spaceId,
    staleTime: 5 * 60 * 1000,
    queryFn: () => fetchFoodDirectory(spaceId!),
  });
}
