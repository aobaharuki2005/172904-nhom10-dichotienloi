import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useSessionStore } from '@/api';
import { Banner } from '@/components/Banner';
import { SubHeader } from '@/components/SubHeader';
import { useFoodDirectory } from '@/features/catalog/queries';
import { rememberSpace } from '@/features/home/rememberedSpace';
import { AddToPlanSheet } from '@/features/plan/AddToPlanSheet';
import { AIRecommendations } from '@/features/plan/AIRecommendations';
import { MissingSheet } from '@/features/recipes/MissingSheet';
import { fetchRecipe, type Recipe } from '@/features/recipes/recipes';
import { failureMessage } from '@/features/shared/messages';
import { useSpaceStore } from '@/state/space';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';

export default function AIRecommendationScreen() {
  const params = useLocalSearchParams<{ spaceId?: string; jobId?: string }>();
  const spaceId = typeof params.spaceId === 'string' ? params.spaceId : '';
  const jobId = typeof params.jobId === 'string' ? params.jobId : '';
  const setSpace = useSpaceStore((state) => state.setSpaceId);
  const userId = useSessionStore((state) => state.session?.userId);
  const directory = useFoodDirectory(spaceId || null).data;
  const [planRecipe, setPlanRecipe] = useState<Recipe | null>(null);
  const [missing, setMissing] = useState<{ recipe: Recipe; servings: number } | null>(null);

  useEffect(() => {
    if (!spaceId) return;
    setSpace(spaceId);
    if (userId) void rememberSpace(userId, spaceId);
  }, [spaceId, userId, setSpace]);

  async function addMissing(recipeId: string, servings: number) {
    if (!spaceId) return;
    try {
      const full = await fetchRecipe(spaceId, recipeId, servings);
      setMissing({ recipe: full, servings });
    } catch (error) {
      useToastStore.getState().show(failureMessage(error));
    }
  }

  const names = Object.fromEntries(Object.entries(directory ?? {}).map(([id, food]) => [id, food.name]));

  function activateSpace() {
    if (!spaceId) return;
    setSpace(spaceId);
    if (userId) void rememberSpace(userId, spaceId);
  }

  return (
    <View style={styles.screen}>
      <SubHeader title="Gợi ý bằng AI" />
      <ScrollView contentContainerStyle={styles.body}>
        {spaceId && jobId ? (
          <AIRecommendations
            spaceId={spaceId}
            jobId={jobId}
            onActivateSpace={activateSpace}
            onOpen={(id, guide) => {
              activateSpace();
              router.push({ pathname: '/recipe-detail', params: { id, ...(guide ? { guide: '1' } : {}) } });
            }}
            onAddToPlan={(recipe) => setPlanRecipe(recipe)}
            onAddMissing={(recipeId, servings) => void addMissing(recipeId, servings)}
          />
        ) : <Banner tone="warning" message="Không tìm thấy gợi ý AI." />}
      </ScrollView>
      <AddToPlanSheet
        visible={!!planRecipe}
        recipe={planRecipe ? { id: planRecipe.id, name: planRecipe.name, mealSlot: planRecipe.mealSlot || undefined } : null}
        onClose={() => setPlanRecipe(null)}
      />
      {missing ? <MissingSheet visible recipe={missing.recipe} servings={missing.servings} names={names} onClose={() => setMissing(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  body: { padding: 16 },
});
