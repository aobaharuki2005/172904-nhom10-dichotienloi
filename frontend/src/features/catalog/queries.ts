import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { api, useSessionStore, type Schemas } from '@/api';
import { fetchFoodDirectory, type FoodDirectory } from '@/features/catalog/foods';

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

function foldSearchText(value: string) {
  return value.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim().replace(/\s+/g, ' ');
}

/** Gợi ý từ cache ngay trong lúc gõ, sau đó lấy xếp hạng và ảnh mới nhất từ Q02. */
export function useFoodSuggest(spaceId: string | null, q: string) {
  const client = useQueryClient();
  const term = foldSearchText(q);
  const [debounced, setDebounced] = useState('');
  const eligible = !!spaceId && term.length >= 2 && term.length <= 100;
  useEffect(() => {
    if (!eligible) return;
    const timer = setTimeout(() => setDebounced(term), 150);
    return () => clearTimeout(timer);
  }, [term, eligible]);

  const directory = client.getQueryData<FoodDirectory>(['food-directory', spaceId]);
  const cached = useMemo(() => {
    if (!eligible || !directory) return undefined;
    const matches = Object.values(directory).flatMap((food) => {
      const name = foldSearchText(food.name);
      return name.includes(term) ? [{ food, rank: name === term ? 0 : name.startsWith(term) ? 1 : 2 }] : [];
    });
    return matches.sort((a, b) => a.rank - b.rank || a.food.name.localeCompare(b.food.name, 'vi'))
      .slice(0, 10).map(({ food }) => food);
  }, [directory, eligible, term]);

  const query = useQuery({
    queryKey: ['food-suggest', spaceId, term],
    enabled: eligible && term === debounced,
    staleTime: 60 * 1000,
    retry: false,
    queryFn: async ({ signal }) => {
      const r = await api.request<{ items: FoodHit[] }>({ path: `/spaces/${spaceId}/foods/suggest`, query: { q: term, limit: 10 }, signal });
      return r.data.items.filter((i) => i.type === 'food');
    },
  });
  const data = query.data ?? cached;
  return { ...query, data, isLoading: eligible && !data?.length && (term !== debounced || query.isLoading) };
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
