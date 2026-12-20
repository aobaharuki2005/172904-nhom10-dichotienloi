import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Pill } from '@/components/Pill';
import { Stepper } from '@/components/Stepper';
import { useActiveSpace } from '@/features/home/queries';
import { useSpaceDetail } from '@/features/groups/queries';
import { formatDate, parseDate, todayVn } from '@/features/shared/format';
import { failureMessage } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { addWithDuplicates, type DuplicateChoice } from './addMeals';
import { defaultServings, draftToMealInput, fetchMeals, hasMealErrors, MEAL_MSG, MEAL_SLOT_LABEL, MEAL_SLOTS, isPlannable, slotTitle, validateMeal, type Meal, type MealSlot } from './plan';

interface Props {
  visible: boolean;
  recipe: { id: string; name: string; mealSlot?: '' | MealSlot } | null;
  initial?: { date?: string; mealSlot?: MealSlot; servings?: number };
  onClose: () => void;
}

/** UC18 · 03 Thêm vào lịch (dùng chung cho UC15, UC16, UC18): chọn ngày, bữa, khẩu phần cho một công thức đã biết rồi thêm món Dự kiến (M02). */
export function AddToPlanSheet({ visible, recipe, initial, onClose }: Props) {
  const { spaceId, space } = useActiveSpace();
  const detail = useSpaceDetail(space?.kind === 'family' ? space.id : undefined);
  const queryClient = useQueryClient();
  const [dateText, setDateText] = useState(() => formatDate(todayVn()));
  const [slot, setSlot] = useState<MealSlot>('dinner');
  const [servings, setServings] = useState(1);
  const [error, setError] = useState<{ date?: string } | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [duplicate, setDuplicate] = useState<Meal | null>(null);
  const resolver = useRef<((c: DuplicateChoice) => void) | null>(null);

  const members = detail.data?.members.length;
  useEffect(() => {
    if (!visible || !recipe) return;
    const today = todayVn();
    setDateText(formatDate(initial?.date && isPlannable(initial.date, today) ? initial.date : today));
    setSlot(initial?.mealSlot ?? (recipe.mealSlot || 'dinner'));
    setServings(initial?.servings ?? defaultServings(space?.kind, members));
    setError(null);
    setBanner(null);
  }, [visible, recipe?.id]);

  async function submit() {
    if (busy || !spaceId || !recipe) return;
    const date = parseDate(dateText);
    const today = todayVn();
    if (!date) {
      setError({ date: 'Ngày không hợp lệ: nhập theo dd/MM/yyyy.' });
      return;
    }
    const errs = validateMeal({ recipeId: recipe.id, name: recipe.name, date, slot, servings }, today);
    setError(errs);
    setBanner(null);
    if (hasMealErrors(errs)) return;
    setBusy(true);
    try {
      const existing = (await fetchMeals(spaceId, date, date)).filter((m) => m.mealSlot === slot);
      await addWithDuplicates(spaceId, [draftToMealInput({ recipeId: recipe.id, name: recipe.name, date, slot, servings })], existing, (dup) => {
        setDuplicate(dup);
        return new Promise((resolve) => {
          resolver.current = resolve;
        });
      });
      await queryClient.invalidateQueries({ queryKey: ['meals'] });
      useToastStore.getState().show(MEAL_MSG.saved);
      onClose();
      router.navigate('/(app)/plan');
    } catch (e) {
      setBanner(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <BottomSheet visible={visible} title={recipe ? `Thêm ${recipe.name} vào lịch` : ''} onClose={onClose}>
      <View style={styles.body}>
        {banner ? <Banner message={banner} /> : null}
        <Field label="Ngày" value={dateText} onChangeText={(t) => { setDateText(t); setError(null); }} keyboardType="numbers-and-punctuation" error={error?.date} trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />} />
        <View style={styles.group}>
          <Text style={styles.label}>Bữa</Text>
          <View style={styles.pills}>
            {MEAL_SLOTS.map((s) => (
              <Pill key={s} label={MEAL_SLOT_LABEL[s]} selected={slot === s} onPress={() => setSlot(s)} />
            ))}
          </View>
        </View>
        <View style={styles.row}>
          <Text style={[styles.label, styles.grow]}>Khẩu phần</Text>
          <Stepper label="số khẩu phần" value={servings} onChange={setServings} />
        </View>
        <Button label="Thêm" loading={busy} onPress={() => void submit()} />
      </View>
    </BottomSheet>
      <Dialog
        visible={!!duplicate}
        title="Món đã có trong bữa"
        message={duplicate ? `${duplicate.name} đã có trong bữa ${slotTitle(duplicate.date, duplicate.mealSlot).replace(/^(\S+) /, (_m, w) => `${w.toLowerCase()} `)} (${duplicate.servings} khẩu phần).` : ''}
        primaryLabel="Tăng khẩu phần"
        onPrimary={() => { setDuplicate(null); resolver.current?.('increase'); }}
        secondaryLabel="Thêm dòng mới"
        onSecondary={() => { setDuplicate(null); resolver.current?.('new'); }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12 },
  group: { gap: 8 },
  label: { fontFamily: font.medium, fontSize: 14, color: colors.black },
  pills: { flexDirection: 'row', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
});
