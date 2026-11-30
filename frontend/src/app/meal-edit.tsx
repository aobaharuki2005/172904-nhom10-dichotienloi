import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Pill } from '@/components/Pill';
import { Stepper } from '@/components/Stepper';
import { TextButton } from '@/components/TextButton';
import { useCatalog, useFoodDirectory } from '@/features/catalog/queries';
import { ChoiceSheet, SelectBox } from '@/features/fridge/pickers';
import { useActiveSpace } from '@/features/home/queries';
import { deleteMeal, dayLabel, hasMealErrors, MEAL_MSG, MEAL_SLOT_LABEL, MEAL_SLOTS, restoreMeal, updateMeal, validateMeal, type MealPatch, type MealSlot } from '@/features/plan/plan';
import { useMeals } from '@/features/plan/queries';
import { useRecipe, useRecipes } from '@/features/recipes/queries';
import { shortageNames } from '@/features/recipes/recipes';
import { formatDate, parseDate, todayVn } from '@/features/shared/format';
import { failureMessage, MSG33 } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC17 · C1 Sửa món chưa nấu: đổi món, khẩu phần, bữa, ngày (M03 kèm If-Match); báo thiếu nguyên liệu theo khẩu phần mới; "Xóa khỏi lịch". */
export default function MealEditScreen() {
  const { top } = useSafeAreaInsets();
  const { id, date: dateParam } = useLocalSearchParams<{ id: string; date: string }>();
  const { spaceId } = useActiveSpace();
  const queryClient = useQueryClient();
  const catalog = useCatalog().data;
  const directory = useFoodDirectory(spaceId).data;
  const today = todayVn();
  const meals = useMeals(dateParam ?? today, dateParam ?? today);
  const meal = meals.data?.find((m) => m.id === id);
  const mine = useRecipes('space');
  const templates = useRecipes('template');

  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [servings, setServings] = useState(1);
  const [slot, setSlot] = useState<MealSlot>('dinner');
  const [dateText, setDateText] = useState('');
  const [errors, setErrors] = useState<{ name?: string; date?: string }>({});
  const [loaded, setLoaded] = useState(false);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!meal || loaded) return;
    setRecipeId(meal.recipeId);
    setName(meal.name);
    setServings(meal.servings);
    setSlot(meal.mealSlot);
    setDateText(formatDate(meal.date));
    setLoaded(true);
  }, [meal, loaded]);

  useEffect(() => {
    if (meal && meal.status === 'cooked') {
      useToastStore.getState().show(MEAL_MSG.cookedLocked);
      router.back();
    }
  }, [meal?.status]);

  const recipe = useRecipe(recipeId ?? undefined, servings);
  const names = Object.fromEntries(Object.entries(directory ?? {}).map(([k, v]) => [k, v.name]));
  const shortages = recipe.data && recipeId ? shortageNames(recipe.data, catalog, names) : [];
  const allRecipes = [...(mine.data ?? []), ...(templates.data ?? [])];
  const recipeName = recipeId ? (allRecipes.find((r) => r.id === recipeId)?.name ?? recipe.data?.name ?? name) : '';

  async function save() {
    if (busy || !spaceId || !meal) return;
    const date = parseDate(dateText);
    const errs = validateMeal({ recipeId, name, date: date ?? meal.date, slot, servings }, today, undefined);
    // Chỉ kiểm tra cửa sổ BR18 khi đổi ngày (món Dự kiến đã quá hạn vẫn sửa được các trường khác).
    if (date === meal.date) delete errs.date;
    if (!date) errs.date = 'Ngày không hợp lệ: nhập theo dd/MM/yyyy.';
    setErrors(errs);
    setBanner(null);
    if (hasMealErrors(errs) || !date) return;
    const patch: MealPatch = {};
    if (recipeId !== meal.recipeId) patch.recipeId = recipeId;
    if (!recipeId && name.trim() !== meal.name) patch.name = name.trim();
    if (date !== meal.date) patch.date = date;
    if (slot !== meal.mealSlot) patch.mealSlot = slot;
    if (servings !== meal.servings) patch.servings = servings;
    if (Object.keys(patch).length === 0) {
      router.back();
      return;
    }
    setBusy(true);
    try {
      await updateMeal(spaceId, meal, patch);
      await queryClient.invalidateQueries({ queryKey: ['meals'] });
      useToastStore.getState().show(MEAL_MSG.saved);
      router.back();
    } catch (e) {
      setBanner(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy || !spaceId || !meal) return;
    setBusy(true);
    try {
      await deleteMeal(spaceId, meal.id);
      await queryClient.invalidateQueries({ queryKey: ['meals'] });
      router.back();
      useToastStore.getState().show(`Đã xóa ${meal.name}.`, {
        label: 'Hoàn tác',
        onPress: () => {
          void restoreMeal(spaceId, meal)
            .then(() => queryClient.invalidateQueries({ queryKey: ['meals'] }))
            .catch((e) => useToastStore.getState().show(failureMessage(e)));
        },
      });
    } catch (e) {
      setBanner(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={() => router.back()}>
          <Icon name="clear" size={24} color={colors.black} />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title}>Sửa món</Text>
          {meal ? <Text style={styles.subtitle}>{`${MEAL_SLOT_LABEL[meal.mealSlot]} · ${dayLabel(meal.date)}`}</Text> : null}
        </View>
      </View>

      {meals.isError ? (
        <View style={styles.content}>
          <Banner message={MSG33} />
          <TextButton label="Thử lại" onPress={() => void meals.refetch()} />
        </View>
      ) : !meal || !loaded ? (
        <ActivityIndicator style={styles.loading} color={colors.green.primary} />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {banner ? (
              <View>
                <Banner message={banner} />
                <TextButton label="Thử lại" onPress={() => void save()} />
              </View>
            ) : null}
            {recipeId ? (
              <SelectBox label="Món" value={recipeName} onPress={() => setPicking(true)} />
            ) : (
              <Field label="Tên món tự do" value={name} onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: undefined })); }} error={errors.name} maxLength={100} />
            )}
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Khẩu phần</Text>
              <Stepper label="khẩu phần" value={servings} onChange={setServings} />
            </View>
            <View style={styles.group}>
              <Text style={styles.rowLabel}>Bữa</Text>
              <View style={styles.pills}>
                {MEAL_SLOTS.map((s) => (
                  <Pill key={s} label={MEAL_SLOT_LABEL[s]} selected={slot === s} onPress={() => setSlot(s)} />
                ))}
              </View>
            </View>
            <Field label="Ngày" value={dateText} onChangeText={(t) => { setDateText(t); setErrors((e) => ({ ...e, date: undefined })); }} keyboardType="numbers-and-punctuation" error={errors.date} trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />} />
            {shortages.length > 0 ? (
              <View style={styles.warn}>
                <Icon name="alert" size={20} color={colors.amber.dark} />
                <Text style={styles.warnText}>{`Với ${servings} khẩu phần: thiếu ${shortages.join(', ')}.`}</Text>
              </View>
            ) : null}
          </ScrollView>
          <BottomCtaBar>
            <Button label="Lưu" loading={busy} onPress={() => void save()} />
            <TextButton label="Xóa khỏi lịch" style={styles.delete} onPress={() => void remove()} />
          </BottomCtaBar>
        </>
      )}

      <ChoiceSheet
        visible={picking}
        title="Chọn món"
        options={allRecipes.map((r) => ({ id: r.id, label: r.name }))}
        selectedId={recipeId}
        onSelect={(rid) => { setRecipeId(rid); setPicking(false); }}
        onClose={() => setPicking(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingBottom: 8 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  loading: { marginTop: 32 },
  content: { gap: 16, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLabel: { fontFamily: font.medium, fontSize: 14, color: colors.black },
  group: { gap: 8 },
  pills: { flexDirection: 'row', gap: 8 },
  warn: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.amber.light },
  warnText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.amber.dark },
  delete: { alignSelf: 'center' },
});
