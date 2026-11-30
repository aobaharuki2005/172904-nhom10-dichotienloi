import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSessionStore } from '@/api';
import { useSpaceStore } from '@/state/space';

import { fetchRecipe, fetchRecipes, type RecipeSource } from './recipes';

const useSignedIn = () => useSessionStore((s) => !!s.session);

/** Bộ sưu tập công thức theo nguồn (R01). */
export function useRecipes(source: RecipeSource, q = '') {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const signedIn = useSignedIn();
  return useQuery({ queryKey: ['recipes', spaceId, source, q.trim()], enabled: signedIn && !!spaceId, queryFn: () => fetchRecipes(spaceId!, { source, q }) });
}

/** Mã công thức yêu thích của người dùng (R01 `source=favorite`); Recipe không có cờ yêu thích. */
export function useFavoriteIds() {
  const q = useRecipes('favorite');
  return { ...q, ids: new Set((q.data ?? []).map((r) => r.id)) };
}

/** Chi tiết công thức và đối chiếu nguyên liệu theo khẩu phần (R03). */
export function useRecipe(recipeId: string | undefined, servings?: number) {
  const spaceId = useSpaceStore((s) => s.spaceId);
  return useQuery({ queryKey: ['recipe', spaceId, recipeId, servings ?? null], enabled: !!spaceId && !!recipeId, queryFn: () => fetchRecipe(spaceId!, recipeId!, servings), placeholderData: keepPreviousData });
}

/** Làm mới mọi truy vấn công thức sau thao tác ghi (và lịch, vì xóa công thức đổi món đã lập). */
export function useInvalidateRecipes() {
  const client = useQueryClient();
  return () => Promise.all([['recipes'], ['recipe'], ['meals'], ['suggestions'], ['food-directory'], ['search']].map((queryKey) => client.invalidateQueries({ queryKey })));
}
