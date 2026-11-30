import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { SegmentedTabs } from '@/components/SegmentedTabs';
import { useActiveSpace } from '@/features/home/queries';
import { useSpaceDetail } from '@/features/groups/queries';
import { useRecipes } from '@/features/recipes/queries';
import type { Recipe } from '@/features/recipes/recipes';
import { failureMessage } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { addWithDuplicates, type DuplicateChoice } from './addMeals';
import { defaultServings, MEAL_MSG, MEAL_SLOT_LABEL, slotTitle, type Meal, type MealSlot, type NewMeal } from './plan';
import { checkKey, useRecipeChecks, useSuggestions } from './queries';
import { isServingsUnsupported, missingLabel, SUGGEST_MSG, suggestionLabel, suggestionMode } from './suggestions';

type Tab = 'suggest' | 'favorite' | 'all';
const TABS = [
  { value: 'suggest' as const, label: 'Gợi ý cho bạn' },
  { value: 'favorite' as const, label: 'Yêu thích' },
  { value: 'all' as const, label: 'Tất cả công thức' },
];

interface Props {
  visible: boolean;
  date: string;
  slot: MealSlot;
  /** Các món đang có trong bữa này, để hỏi khi thêm trùng (E03). */
  slotMeals: Meal[];
  onClose: () => void;
}

function parseServings(text: string): number | null {
  const t = text.trim();
  return /^\d{1,2}$/.test(t) && Number(t) >= 1 && Number(t) <= 20 ? Number(t) : null;
}

/** UC17 · A2 Chọn món (nhiều món một lần) và E02a nhập tên món tự do; thêm món trùng trong bữa thì hỏi tăng khẩu phần hay thêm dòng mới (E03). */
export function AddMealSheet({ visible, date, slot, slotMeals, onClose }: Props) {
  const { spaceId, space } = useActiveSpace();
  const detail = useSpaceDetail(space?.kind === 'family' ? space.id : undefined);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('suggest');
  const [mode, setMode] = useState<'pick' | 'free'>('pick');
  const [selected, setSelected] = useState<string[]>([]);
  const [freeName, setFreeName] = useState('');
  const [servingsText, setServingsText] = useState('1');
  const [error, setError] = useState<{ name?: string; servings?: string } | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [duplicate, setDuplicate] = useState<{ meal: Meal } | null>(null);
  const resolver = useRef<((c: DuplicateChoice) => void) | null>(null);

  const favorites = useRecipes('favorite');
  const mine = useRecipes('space');
  const templates = useRecipes('template');
  const members = detail.data?.members.length;

  useEffect(() => {
    if (!visible) return;
    setTab('suggest');
    setMode('pick');
    setSelected([]);
    setFreeName('');
    setServingsText(String(defaultServings(space?.kind, members)));
    setError(null);
    setBanner(null);
  }, [visible, date, slot]);

  const servings = parseServings(servingsText) ?? 1;
  const suggest = useSuggestions({ date, mealSlot: slot, servings }, visible && mode === 'pick' && tab === 'suggest');
  const suggested = suggest.data?.items ?? [];
  const suggestMode = suggest.data ? suggestionMode(suggest.data) : 'normal';
  const list: Recipe[] = tab === 'favorite' ? (favorites.data ?? []) : tab === 'all' ? [...(mine.data ?? []), ...(templates.data ?? [])] : [];
  const checks = useRecipeChecks(visible && mode === 'pick' ? list.slice(0, 20).map((r) => ({ recipeId: r.id, servings })) : []);
  const loading = tab === 'favorite' ? favorites.isLoading : tab === 'all' ? mine.isLoading || templates.isLoading : false;

  function ask(meal: Meal): Promise<DuplicateChoice> {
    setDuplicate({ meal });
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }

  function answer(choice: DuplicateChoice) {
    setDuplicate(null);
    resolver.current?.(choice);
    resolver.current = null;
  }

  async function submit() {
    if (busy || !spaceId) return;
    const n = parseServings(servingsText);
    const errs: { name?: string; servings?: string } = {};
    if (n === null) errs.servings = MEAL_MSG.servingsInvalid;
    if (mode === 'free') {
      const name = freeName.trim();
      if (!name) errs.name = MEAL_MSG.required;
      else if (name.length < 2 || name.length > 100) errs.name = MEAL_MSG.nameInvalid;
    }
    setError(errs);
    setBanner(null);
    if (errs.name || errs.servings || n === null) return;
    const inputs: NewMeal[] = mode === 'free' ? [{ name: freeName.trim(), date, mealSlot: slot, servings: n }] : selected.map((id) => ({ recipeId: id, date, mealSlot: slot, servings: n }));
    if (inputs.length === 0) return;
    setBusy(true);
    try {
      const r = await addWithDuplicates(spaceId, inputs, slotMeals, (dup) => ask(dup));
      await queryClient.invalidateQueries({ queryKey: ['meals'] });
      useToastStore.getState().show(MEAL_MSG.saved);
      onClose();
      return r;
    } catch (e) {
      setBanner(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const title = `Thêm món · ${slotTitle(date, slot)}`;
  const canAdd = mode === 'free' ? true : selected.length > 0;

  return (
    <>
      <BottomSheet visible={visible} title={title} onClose={onClose}>
        <View style={styles.body}>
          {banner ? <Banner message={banner} /> : null}
          {mode === 'pick' ? (
            <>
              <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
              <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
                {tab === 'suggest' ? (
                  suggest.isLoading ? (
                    <Text style={styles.hint}>Đang tải…</Text>
                  ) : suggest.isError ? (
                    <Text style={styles.hint}>{isServingsUnsupported(suggest.error) ? SUGGEST_MSG.servingsUnsupported : failureMessage(suggest.error)}</Text>
                  ) : suggestMode === 'emptyPantry' ? (
                    <Text style={styles.hint}>{SUGGEST_MSG.emptyPantry}</Text>
                  ) : (
                    <>
                      {suggestMode === 'belowThreshold' ? <Text style={styles.hint}>{SUGGEST_MSG.noMatch}</Text> : null}
                      {suggested.length === 0 && suggestMode === 'normal' ? <Text style={styles.hint}>{SUGGEST_MSG.noMatch}</Text> : null}
                      {suggested.map((item) => {
                        const r = item.recipe;
                        const on = selected.includes(r.id);
                        return (
                          <Pressable key={r.id} accessibilityRole="checkbox" accessibilityLabel={r.name} accessibilityState={{ checked: on }} style={styles.row} onPress={() => setSelected(on ? selected.filter((x) => x !== r.id) : [...selected, r.id])}>
                            <View style={[styles.box, on && styles.boxOn]}>{on ? <Icon name="check" size={16} color={colors.white} /> : null}</View>
                            <View style={styles.texts}>
                              <Text style={[styles.name, !on && styles.nameOff]} numberOfLines={1}>{r.name}</Text>
                              <Text style={styles.sub}>{suggestMode === 'belowThreshold' ? missingLabel(item) : suggestionLabel(item)}</Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </>
                  )
                ) : loading ? (
                  <Text style={styles.hint}>Đang tải…</Text>
                ) : list.length === 0 ? (
                  <Text style={styles.hint}>{tab === 'favorite' ? 'Chưa có công thức yêu thích.' : 'Chưa có công thức nào.'}</Text>
                ) : (
                  list.map((r) => {
                    const on = selected.includes(r.id);
                    const check = checks[checkKey(r.id, servings)];
                    const sub = !check || check.state === 'loading' ? 'Đang đối chiếu…' : check.state === 'ok' ? 'Đủ nguyên liệu' : check.state === 'short' ? `Thiếu ${check.shortages.length} nguyên liệu` : `${r.cookMinutes} phút`;
                    return (
                      <Pressable key={r.id} accessibilityRole="checkbox" accessibilityLabel={r.name} accessibilityState={{ checked: on }} style={styles.row} onPress={() => setSelected(on ? selected.filter((x) => x !== r.id) : [...selected, r.id])}>
                        <View style={[styles.box, on && styles.boxOn]}>{on ? <Icon name="check" size={16} color={colors.white} /> : null}</View>
                        <View style={styles.texts}>
                          <Text style={[styles.name, !on && styles.nameOff]} numberOfLines={1}>{r.name}</Text>
                          <Text style={styles.sub}>{sub}</Text>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>
            </>
          ) : (
            <Field label="Tên món tự do *" value={freeName} onChangeText={(t) => { setFreeName(t); setError(null); }} error={error?.name} hint="Món không gắn công thức, không đối chiếu nguyên liệu" maxLength={100} />
          )}

          <View style={styles.servingRow}>
            <Text style={styles.servingLabel}>Khẩu phần</Text>
            <View style={[styles.qtyBox, error?.servings ? styles.qtyError : null]}>
              <TextInput underlineColorAndroid="transparent" accessibilityLabel="Khẩu phần" keyboardType="number-pad" value={servingsText} onChangeText={(t) => { setServingsText(t); setError(null); }} style={styles.qtyInput} />
            </View>
            <Text style={styles.unit}>khẩu phần</Text>
          </View>
          {error?.servings ? <Text style={styles.error}>{error.servings}</Text> : null}

          {mode === 'pick' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Hoặc nhập tên món tự do" style={styles.link} onPress={() => { setMode('free'); setError(null); }}>
              <Text style={styles.linkText}>Hoặc nhập tên món tự do ›</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Chọn từ công thức" style={styles.link} onPress={() => { setMode('pick'); setError(null); }}>
              <Text style={styles.linkText}>‹ Chọn từ công thức</Text>
            </Pressable>
          )}
          <Button label="Thêm" loading={busy} disabled={!canAdd} onPress={() => void submit()} />
        </View>
      </BottomSheet>

      <Dialog
        visible={!!duplicate}
        title="Món đã có trong bữa"
        message={duplicate ? `${duplicate.meal.name} đã có trong bữa ${MEAL_SLOT_LABEL[slot].toLowerCase()} ${slotTitle(date, slot).replace(`${MEAL_SLOT_LABEL[slot]} `, '')} (${duplicate.meal.servings} khẩu phần).` : ''}
        primaryLabel="Tăng khẩu phần"
        onPrimary={() => answer('increase')}
        secondaryLabel="Thêm dòng mới"
        onSecondary={() => answer('new')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12 },
  list: { maxHeight: 260 },
  hint: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, paddingVertical: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: colors.gray.g03, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green.primary, borderColor: colors.green.primary },
  texts: { flex: 1, gap: 2 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  nameOff: { color: colors.gray.g04 },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  servingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  servingLabel: { flex: 1, fontFamily: font.medium, fontSize: 14, color: colors.black },
  qtyBox: { width: 76, height: 40, borderRadius: 8, borderWidth: 1, borderColor: colors.gray.g03, paddingHorizontal: 10, justifyContent: 'center' },
  qtyError: { borderColor: colors.red.primary, borderWidth: 1.5 },
  qtyInput: { padding: 0, textAlign: 'right', fontFamily: font.medium, fontSize: 16, color: colors.black },
  unit: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  error: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.red.dark },
  link: { height: 48, justifyContent: 'center' },
  linkText: { fontFamily: font.semibold, fontSize: 14, color: colors.green.secondary },
});
