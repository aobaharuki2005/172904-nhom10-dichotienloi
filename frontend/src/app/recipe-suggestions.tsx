import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Pill } from '@/components/Pill';
import { StatusChip } from '@/components/StatusChip';
import { TextButton } from '@/components/TextButton';
import { useFoodDirectory } from '@/features/catalog/queries';
import { useSpaceDetail } from '@/features/groups/queries';
import { useActiveSpace } from '@/features/home/queries';
import { AddToPlanSheet } from '@/features/plan/AddToPlanSheet';
import { AIRecommendations } from '@/features/plan/AIRecommendations';
import { defaultServings, type MealSlot } from '@/features/plan/plan';
import { useSuggestions } from '@/features/plan/queries';
import { SuggestionCard } from '@/features/plan/SuggestionCard';
import { filterLabel, SuggestionFilterSheet, type SuggestionFilter } from '@/features/plan/SuggestionFilterSheet';
import { isServingsUnsupported, SUGGEST_MSG, suggestionMode } from '@/features/plan/suggestions';
import { MissingSheet } from '@/features/recipes/MissingSheet';
import { useRecipes } from '@/features/recipes/queries';
import { fetchRecipe, type Recipe } from '@/features/recipes/recipes';
import { failureMessage } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner'];

/** UC18 · 02 Gợi ý món ăn: danh sách theo điểm (M05), bộ lọc bữa và khẩu phần (01), tủ trống (E01) và chưa có món phù hợp (E02, MSG31). */
export default function RecipeSuggestionsScreen() {
  const { top, bottom } = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string; mealSlot?: string }>();
  const { spaceId, space } = useActiveSpace();
  const members = useSpaceDetail(space?.kind === 'family' ? space.id : undefined).data?.members.length;
  const directory = useFoodDirectory(spaceId).data;
  const [filter, setFilter] = useState<SuggestionFilter | null>(null);
  const [filtering, setFiltering] = useState(false);
  const [planRecipe, setPlanRecipe] = useState<Recipe | null>(null);
  const [missing, setMissing] = useState<{ recipe: Recipe; servings: number } | null>(null);

  const initialSlot = SLOTS.find((s) => s === params.mealSlot);
  const active: SuggestionFilter = filter ?? { mealSlot: initialSlot, servings: defaultServings(space?.kind, members) };
  const query = useSuggestions({ mealSlot: active.mealSlot, servings: active.servings, ...(params.date ? { date: params.date } : {}) });
  useRefetchOnFocus(query.refetch);
  const mode = query.data ? suggestionMode(query.data) : 'normal';
  const templates = useRecipes('template');
  const spaceLabel = space?.kind === 'personal' ? 'Cá nhân' : (space?.name ?? '');

  const open = (id: string, guide?: true) => router.push({ pathname: '/recipe-detail', params: { id, ...(guide ? { guide: '1' } : {}) } });

  async function openMissing(item: Recipe) {
    if (!spaceId) return;
    try {
      const full = await fetchRecipe(spaceId, item.id, active.servings);
      setMissing({ recipe: full, servings: active.servings });
    } catch (e) {
      useToastStore.getState().show(failureMessage(e));
    }
  }

  const ingredientNames = (r: Recipe) => r.ingredients.slice(0, 3).map((i) => directory?.[i.foodId]?.name).filter(Boolean).join(', ');
  const names = Object.fromEntries(Object.entries(directory ?? {}).map(([k, v]) => [k, v.name]));

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.iconButton} onPress={() => router.back()}>
          <Icon name="chevronLeft" />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>Gợi ý món ăn</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{`Từ thực phẩm sẵn có · ${spaceLabel}`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Bộ lọc" style={styles.iconButton} onPress={() => setFiltering(true)}>
          <Icon name="filter" size={40} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {mode !== 'emptyPantry' ? <Pill label={filterLabel(active)} selected style={styles.filterPill} /> : null}
        {query.isLoading ? (
          <ActivityIndicator style={styles.loading} color={colors.green.primary} />
        ) : query.isError ? (
          <View style={styles.error}>
            <Banner message={isServingsUnsupported(query.error) ? SUGGEST_MSG.servingsUnsupported : failureMessage(query.error)} />
            <TextButton label="Thử lại" onPress={() => void query.refetch()} />
          </View>
        ) : mode === 'emptyPantry' ? (
          <>
            <Banner tone="warning" message={SUGGEST_MSG.emptyPantry} />
            <Button label="Thêm thực phẩm" onPress={() => router.push('/pantry-add')} />
            <Text style={styles.section}>Công thức mẫu phổ biến</Text>
            {!templates.isLoading && (templates.data ?? []).length === 0 ? <Text style={styles.empty}>Chưa có công thức mẫu nào.</Text> : null}
            {(templates.data ?? []).slice(0, 5).map((r) => (
              <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.name} style={styles.template} onPress={() => open(r.id)}>
                <View style={styles.texts}>
                  <Text style={styles.name}>{r.name}</Text>
                  <Text style={styles.meta}>{[r.cookMinutes > 0 ? `${r.cookMinutes} phút` : '', ingredientNames(r)].filter(Boolean).join(' · ')}</Text>
                  <StatusChip label="Công thức mẫu" tone="gray" />
                </View>
                <Icon name="chevronRight" size={20} color={colors.gray.g04} />
              </Pressable>
            ))}
          </>
        ) : (
          <>
            {mode === 'belowThreshold' ? <Banner tone="warning" message={SUGGEST_MSG.noMatch} /> : null}
            {query.data && query.data.items.length === 0 && mode === 'normal' ? <Text style={styles.empty}>{SUGGEST_MSG.noMatch}</Text> : null}
            {spaceId && !!query.data?.items.length ? (
              <AIRecommendations
                key={JSON.stringify([spaceId, params.date, active.mealSlot, active.servings])}
                spaceId={spaceId}
                input={{ servings: active.servings, ...(active.mealSlot ? { mealSlot: active.mealSlot } : {}), ...(params.date ? { date: params.date } : {}) }}
                onOpen={open}
              />
            ) : null}
            {(query.data?.items ?? []).map((item) => (
              <SuggestionCard
                key={item.recipe.id}
                item={item}
                variant={mode === 'belowThreshold' ? 'shortage' : 'normal'}
                onOpen={() => open(item.recipe.id)}
                onAddToPlan={() => setPlanRecipe(item.recipe)}
                onAddMissing={() => void openMissing(item.recipe)}
              />
            ))}
          </>
        )}
      </ScrollView>

      <View style={[styles.chatBar, { paddingBottom: bottom + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hỏi đáp món ăn"
          style={styles.chatEntry}
          onPress={() => router.push({ pathname: '/recipe-chat', params: { servings: String(active.servings) } })}
        >
          <Text style={styles.chatPlaceholder}>Hỏi về món ăn, tủ lạnh…</Text>
          <Icon name="chevronRight" size={20} color={colors.gray.g04} />
        </Pressable>
      </View>

      <SuggestionFilterSheet visible={filtering} value={active} onClose={() => setFiltering(false)} onApply={(v) => { setFilter(v); setFiltering(false); }} />
      <AddToPlanSheet visible={!!planRecipe} recipe={planRecipe ? { id: planRecipe.id, name: planRecipe.name, mealSlot: planRecipe.mealSlot || undefined } : null} onClose={() => setPlanRecipe(null)} />
      {missing ? <MissingSheet visible recipe={missing.recipe} servings={missing.servings} names={names} onClose={() => setMissing(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 8, paddingBottom: 8, backgroundColor: colors.white },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  body: { gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40 },
  chatBar: { paddingHorizontal: 16, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.gray.g02, backgroundColor: colors.white },
  chatEntry: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colors.gray.g01 },
  chatPlaceholder: { fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: colors.gray.g04 },
  filterPill: { alignSelf: 'flex-start' },
  loading: { marginTop: 24 },
  error: { gap: 8, alignItems: 'flex-start' },
  section: { fontFamily: font.semibold, fontSize: 18, lineHeight: 26, color: colors.black },
  template: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.gray.g02 },
  texts: { flex: 1, gap: 4 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  empty: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
