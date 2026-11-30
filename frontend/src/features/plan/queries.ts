import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { useCatalog, useFoodDirectory } from '@/features/catalog/queries';
import { fetchRecipe, shortageNames } from '@/features/recipes/recipes';
import { useSpaceStore } from '@/state/space';

import { fetchMeals } from './plan';

/** Các món trong khoảng ngày của không gian đang chọn (M01). */
export function useMeals(from: string, to: string) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSessionStore((s) => !!s.session);
  return useQuery({ queryKey: ['meals', spaceId, from, to], enabled: signedIn && !!spaceId, queryFn: () => fetchMeals(spaceId!, from, to) });
}

/** Làm mới lịch và các danh sách mua sắm sau thao tác ghi (tạo danh sách từ lịch đổi cả danh sách mua sắm). */
export function useInvalidatePlan() {
  const client = useQueryClient();
  return () => Promise.all([['meals'], ['shopping-lists'], ['shopping-list']].map((queryKey) => client.invalidateQueries({ queryKey })));
}

export interface RecipeCheck {
  state: 'loading' | 'ok' | 'short' | 'error';
  /** Nguyên liệu bắt buộc còn thiếu kèm lượng: "Thịt ba chỉ 125 g". */
  shortages: string[];
}

export const checkKey = (recipeId: string, servings: number) => `${recipeId}:${servings}`;

const MAX_CHECKS = 40;

/** Đối chiếu nguyên liệu với tủ cho từng cặp (công thức, khẩu phần) bằng R03; dùng chung cache với màn chi tiết công thức. */
export function useRecipeChecks(pairs: { recipeId: string; servings: number }[]): Record<string, RecipeCheck> {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const catalog = useCatalog().data;
  const directory = useFoodDirectory(spaceId).data;
  const unique = [...new Map(pairs.filter((p) => p.recipeId).map((p) => [checkKey(p.recipeId, p.servings), p])).values()].slice(0, MAX_CHECKS);
  const results = useQueries({
    queries: unique.map((p) => ({
      queryKey: ['recipe', spaceId, p.recipeId, p.servings],
      enabled: !!spaceId,
      staleTime: 60 * 1000,
      queryFn: () => fetchRecipe(spaceId!, p.recipeId, p.servings),
    })),
  });
  const names = Object.fromEntries(Object.entries(directory ?? {}).map(([k, v]) => [k, v.name]));
  const out: Record<string, RecipeCheck> = {};
  unique.forEach((p, i) => {
    const q = results[i];
    const key = checkKey(p.recipeId, p.servings);
    if (q.isError) out[key] = { state: 'error', shortages: [] };
    else if (!q.data) out[key] = { state: 'loading', shortages: [] };
    else {
      const shortages = shortageNames(q.data, catalog, names);
      out[key] = { state: shortages.length > 0 ? 'short' : 'ok', shortages };
    }
  });
  return out;
}
