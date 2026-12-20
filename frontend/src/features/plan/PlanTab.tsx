import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { DashedAddRow } from '@/components/DashedAddRow';
import { Icon } from '@/components/Icon';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TextButton } from '@/components/TextButton';
import { TabHeader } from '@/features/home/TabHeader';
import { useActiveSpace } from '@/features/home/queries';
import { addDays, todayVn } from '@/features/shared/format';
import { failureMessage, MSG33 } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { contentFrame, useContentLayout, contentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

import { Button } from '@/components/Button';

import { AddMealSheet } from './AddMealSheet';
import { RangeSheet } from './RangeSheet';
import { MealCard } from './MealCard';
import { deleteMeal, dayLabel, groupMeals, isCookable, isPlannable, MEAL_HORIZON_DAYS, MEAL_MSG, MEAL_SLOT_LABEL, MEAL_SLOTS, mealsOf, restoreMeal, shiftWeek, updateMeal, weekDays, weekRangeLabel, weekStart, type Meal, type MealSlot } from './plan';
import { checkKey, useMeals, useRecipeChecks } from './queries';
import { WeekGrid } from './WeekGrid';

type Mode = 'week' | 'day';

const MODES = [
  { value: 'week' as const, label: 'Tuần' },
  { value: 'day' as const, label: 'Ngày' },
];

/** UC17 Kế hoạch bữa ăn: chế độ tuần (lưới 7 × 3, kéo thả đổi ô) và chế độ ngày (thẻ món Sửa/Xóa); thêm món bằng "+" ở ô trống. */
export function PlanTab() {
  const { expanded } = useContentLayout();
  const today = todayVn();
  const [mode, setMode] = useState<Mode>('week');
  const [anchor, setAnchor] = useState(today);
  const [adding, setAdding] = useState<{ date: string; slot: MealSlot } | null>(null);
  const [picking, setPicking] = useState(false);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const { spaceId } = useActiveSpace();
  const queryClient = useQueryClient();

  const start = weekStart(anchor);
  const days = weekDays(start);
  const range = mode === 'week' ? { from: days[0], to: days[6] } : { from: anchor, to: anchor };
  const meals = useMeals(range.from, range.to);
  useRefetchOnFocus(meals.refetch);
  const list = meals.data ?? [];
  const grid = useMemo(() => groupMeals(list), [list]);
  const checks = useRecipeChecks(list.filter((m) => m.status === 'planned' && m.recipeId).map((m) => ({ recipeId: m.recipeId!, servings: m.servings })));

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['meals'] });
  const toast = (msg: string, action?: { label: string; onPress: () => void }) => useToastStore.getState().show(msg, action);

  function step(dir: -1 | 1) {
    setAnchor(mode === 'week' ? shiftWeek(start, dir) : addDays(anchor, dir));
  }

  function openAdd(date: string, slot: MealSlot) {
    if (!isPlannable(date, today)) {
      toast(MEAL_MSG.window(MEAL_HORIZON_DAYS));
      return;
    }
    setAdding({ date, slot });
  }

  async function drop(meal: Meal, date: string, slot: MealSlot) {
    if (!spaceId) return;
    if (!isPlannable(date, today)) {
      toast(MEAL_MSG.window(MEAL_HORIZON_DAYS));
      return;
    }
    try {
      await updateMeal(spaceId, meal, { date, mealSlot: slot });
      await refresh();
      toast(MEAL_MSG.saved);
    } catch (e) {
      toast(failureMessage(e));
      await refresh();
    }
  }

  async function remove(meal: Meal) {
    if (!spaceId) return;
    try {
      await deleteMeal(spaceId, meal.id);
      await refresh();
      toast(`Đã xóa ${meal.name}.`, {
        label: 'Hoàn tác',
        onPress: () => {
          void restoreMeal(spaceId, meal)
            .then(refresh)
            .catch((e) => toast(failureMessage(e)));
        },
      });
    } catch (e) {
      toast(failureMessage(e));
    }
  }

  const label = mode === 'week' ? weekRangeLabel(start) : `${dayLabel(anchor)}${anchor === today ? ' · Hôm nay' : ''}`;
  const slotMeals = adding ? mealsOf(grid, adding.date, adding.slot) : [];

  return (
    <View style={styles.root}>
      <TabHeader title="Kế hoạch" />
      <ScrollView scrollEnabled={scrollEnabled} contentContainerStyle={[styles.body, contentFrame.base, expanded && contentFrame.expanded]}>
        <SegmentedControl options={MODES} value={mode} onChange={setMode} />
        <View style={styles.nav}>
          <Pressable accessibilityRole="button" accessibilityLabel={mode === 'week' ? 'Tuần trước' : 'Ngày trước'} style={styles.navButton} onPress={() => step(-1)}>
            <Icon name="chevronLeft" size={24} />
          </Pressable>
          <Text style={styles.navLabel}>{label}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={mode === 'week' ? 'Tuần sau' : 'Ngày sau'} style={styles.navButton} onPress={() => step(1)}>
            <Icon name="chevronRight" size={24} />
          </Pressable>
        </View>

        {meals.isError ? (
          <View style={styles.error}>
            <Banner message={MSG33} />
            <TextButton label="Thử lại" onPress={() => void meals.refetch()} />
          </View>
        ) : meals.isLoading ? (
          <ActivityIndicator style={styles.loading} color={colors.green.primary} />
        ) : mode === 'week' ? (
          <>
            <WeekGrid
              days={days}
              today={today}
              grid={grid}
              checks={checks}
              onCellPress={openAdd}
              onDayPress={(d) => { setAnchor(d); setMode('day'); }}
              onDrop={(m, d, s) => void drop(m, d, s)}
              onDragActive={(a) => setScrollEnabled(!a)}
            />
            <Text style={styles.legend}>✓ đủ nguyên liệu    ! thiếu nguyên liệu    Ăn ngoài: món không gắn công thức</Text>
          </>
        ) : (
          MEAL_SLOTS.map((slot) => {
            const ms = mealsOf(grid, anchor, slot);
            return (
              <View key={slot} style={styles.slot}>
                <Text style={styles.slotLabel}>{MEAL_SLOT_LABEL[slot]}</Text>
                {ms.map((m) => (
                  <MealCard key={m.id} meal={m} check={m.recipeId ? checks[checkKey(m.recipeId, m.servings)] : undefined} onEdit={() => router.push({ pathname: '/meal-edit', params: { id: m.id, date: m.date } })} onDelete={() => void remove(m)} onCook={m.recipeId && isCookable(m, today) ? () => router.push({ pathname: '/cook', params: { mealId: m.id } }) : undefined} />
                ))}
                {ms.length === 0 ? <DashedAddRow label="Thêm món" onPress={() => openAdd(anchor, slot)} /> : <TextButton label="Thêm món" style={styles.addMore} onPress={() => openAdd(anchor, slot)} />}
              </View>
            );
          })
        )}
      </ScrollView>
      <View style={[styles.footer, contentFrame.base, expanded && contentFrame.expanded]}>
        <Button label="Tạo danh sách mua sắm" onPress={() => setPicking(true)} />
      </View>
      <RangeSheet visible={picking} initial={range} onClose={() => setPicking(false)} onConfirm={(r) => { setPicking(false); router.push({ pathname: '/shopping-from-plan', params: r }); }} />

      <AddMealSheet visible={!!adding} date={adding?.date ?? today} slot={adding?.slot ?? 'dinner'} slotMeals={slotMeals} onClose={() => setAdding(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, paddingTop: 12, paddingBottom: 16 },
  footer: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.white },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navButton: { minWidth: contentLayout.touchTarget, minHeight: contentLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontFamily: font.semibold, fontSize: 18, lineHeight: 26, color: colors.black, textAlign: 'center', flexShrink: 1 },
  loading: { marginTop: 24 },
  error: { gap: 8, alignItems: 'flex-start' },
  legend: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  slot: { gap: 8 },
  slotLabel: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  addMore: { alignSelf: 'flex-start' },
});
