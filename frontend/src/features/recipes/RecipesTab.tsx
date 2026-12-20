import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { DashedAddRow } from '@/components/DashedAddRow';
import { SegmentedTabs } from '@/components/SegmentedTabs';
import { TextButton } from '@/components/TextButton';
import { TabHeader } from '@/features/home/TabHeader';
import { useActiveSpace } from '@/features/home/queries';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { MSG33, failureMessage } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { contentFrame, useContentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

import { useFavoriteIds, useInvalidateRecipes, useRecipes } from './queries';
import { RecipeCard } from './RecipeCard';
import { copyRecipe, RECIPE_MSG, RECIPE_SOURCES, setFavorite, type RecipeSource } from './recipes';

const EMPTY: Record<RecipeSource, string> = {
  space: 'Chưa có công thức nào. Tạo công thức đầu tiên hoặc sao chép từ Công thức mẫu.',
  favorite: 'Chưa có công thức yêu thích. Chạm ♡ ở một công thức để thêm vào đây.',
  template: 'Chưa có công thức mẫu.',
};

/** UC15 · 01 Bộ sưu tập công thức: Của tôi, Yêu thích, Công thức mẫu; tim yêu thích (B), sao chép công thức mẫu (E03). */
export function RecipesTab() {
  const { expanded } = useContentLayout();
  const [source, setSource] = useState<RecipeSource>('space');
  const [override, setOverride] = useState<Record<string, boolean>>({});
  const [copying, setCopying] = useState<string | null>(null);
  const { spaceId } = useActiveSpace();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateRecipes();
  const list = useRecipes(source);
  const fav = useFavoriteIds();
  useRefetchOnFocus(list.refetch, fav.refetch);

  const isFavorite = (id: string) => override[id] ?? fav.ids.has(id);

  async function toggle(id: string) {
    const next = !isFavorite(id);
    setOverride((o) => ({ ...o, [id]: next }));
    try {
      await setFavorite(id, next);
      await queryClient.invalidateQueries({ queryKey: ['recipes'] });
      setOverride((o) => {
        const { [id]: _drop, ...rest } = o;
        return rest;
      });
      useToastStore.getState().show(RECIPE_MSG.saved);
    } catch (e) {
      setOverride((o) => {
        const { [id]: _drop, ...rest } = o;
        return rest;
      });
      useToastStore.getState().show(failureMessage(e));
    }
  }

  async function copy(id: string) {
    if (!spaceId || copying) return;
    setCopying(id);
    try {
      const created = await copyRecipe(spaceId, id);
      await invalidate();
      useToastStore.getState().show(RECIPE_MSG.saved);
      router.push({ pathname: '/recipe-form', params: { id: created.id } });
    } catch (e) {
      useToastStore.getState().show(failureMessage(e));
    } finally {
      setCopying(null);
    }
  }

  const recipes = list.data ?? [];

  return (
    <View style={styles.root}>
      <TabHeader title="Công thức" />
      <ScrollView contentContainerStyle={[styles.body, contentFrame.base, expanded && contentFrame.expanded]}>
        <SegmentedTabs tabs={RECIPE_SOURCES.map((s) => ({ value: s.key, label: s.label }))} value={source} onChange={setSource} />
        {source === 'space' ? <DashedAddRow label="Tạo công thức" onPress={() => router.push('/recipe-form')} /> : null}

        {list.isError ? (
          <View style={styles.error}>
            <Banner message={MSG33} />
            <TextButton label="Thử lại" onPress={() => void list.refetch()} />
          </View>
        ) : list.isLoading ? (
          <ActivityIndicator style={styles.loading} color={colors.green.primary} />
        ) : recipes.length === 0 ? (
          <Text style={styles.empty}>{EMPTY[source]}</Text>
        ) : (
          <View style={[styles.list, expanded && styles.grid]}>
            {recipes.map((r) => (
              <RecipeCard
                key={r.id}
                expanded={expanded}
                recipe={r}
                template={source === 'template'}
                favorite={isFavorite(r.id)}
                onToggleFavorite={source === 'template' ? undefined : () => void toggle(r.id)}
                onCopy={() => void copy(r.id)}
                copying={copying === r.id}
                onPress={() => router.push({ pathname: '/recipe-detail', params: { id: r.id } })}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, paddingTop: 12, paddingBottom: 100 },
  list: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', rowGap: 12 },
  loading: { marginTop: 24 },
  error: { gap: 8, alignItems: 'flex-start' },
  empty: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center', paddingVertical: 32 },
});
