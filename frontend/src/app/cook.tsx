import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { newIdempotencyKey } from '@/api';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Icon } from '@/components/Icon';
import { Stepper } from '@/components/Stepper';
import { TextButton } from '@/components/TextButton';
import { useCatalog } from '@/features/catalog/queries';
import { useActiveSpace } from '@/features/home/queries';
import { allocateExpired, allocateLots, buildCookBody, buildCookDraft, canConfirm, COOK_INVALIDATE_KEYS, COOK_MSG, cookErrorKind, cookLineErrors, cookMeal, cookSubtitle, isAlreadyCookedPreview, lineIssue, lotExpiryNote, lotQuantityLabel, shortLabel, type CookDraftLine } from '@/features/plan/cook';
import { dayLabel, MEAL_SLOT_LABEL } from '@/features/plan/plan';
import { useCookPreview } from '@/features/plan/queries';
import { useRecipe } from '@/features/recipes/queries';
import { formatDate, todayVn } from '@/features/shared/format';
import { failureMessage, MSG33 } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC19 · 02 Xác nhận đã nấu: xem trước trừ kho theo FEFO, sửa khẩu phần và lượng thực dùng, thiếu tồn kho (E01, E01b), lô hết hạn phải tích chọn, bỏ qua trừ kho (E02), MSG35 (E03), đã nấu ở nơi khác (E04). */
export default function CookScreen() {
  const { top } = useSafeAreaInsets();
  const { mealId, servings: servingsParam } = useLocalSearchParams<{ mealId: string; servings?: string }>();
  const { spaceId } = useActiveSpace();
  const catalog = useCatalog().data;
  const queryClient = useQueryClient();
  const today = todayVn();
  const [servings, setServings] = useState<number | undefined>(servingsParam ? Number(servingsParam) : undefined);
  const preview = useCookPreview(mealId, servings);
  const meal = preview.data?.meal;
  const recipe = useRecipe(meal?.recipeId ?? undefined, preview.data?.servings);
  const [lines, setLines] = useState<CookDraftLine[]>([]);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const key = useRef<string | null>(null);
  useRefetchOnFocus(preview.refetch);

  const ready = !!preview.data && (!!recipe.data || recipe.isError || !meal?.recipeId);
  useEffect(() => {
    if (!preview.data || !ready) return;
    const units = Object.fromEntries((recipe.data?.ingredients ?? []).map((i) => [i.foodId, i.unitId]));
    setLines(buildCookDraft(preview.data, units, catalog));
    setServings((s) => s ?? preview.data!.servings);
    setBanner(null);
    setShowErrors(false);
    key.current = null;
  }, [preview.data, ready, catalog]);

  // Món đã nấu ở nơi khác: xem trước trả 422 mã 4004 (E04).
  useEffect(() => {
    if (!preview.isError || preview.data) return;
    if (isAlreadyCookedPreview(preview.error)) {
      void queryClient.invalidateQueries({ queryKey: ['meals'] });
      useToastStore.getState().show(COOK_MSG.alreadyCooked);
      router.back();
    }
  }, [preview.isError]);

  const errors = showErrors ? cookLineErrors(lines) : {};
  const ok = canConfirm(lines);

  function edit(i: number, patch: Partial<CookDraftLine>) {
    setLines((prev) => prev.map((l, j) => (j === i ? { ...l, ...patch } : l)));
    key.current = null;
    setBanner(null);
  }

  async function submit(skip: boolean) {
    if (busy || !spaceId || !preview.data) return;
    if (!skip && !ok) {
      setShowErrors(true);
      if (Object.keys(cookLineErrors(lines)).length === 0) setBanner(COOK_MSG.pending);
      return;
    }
    const body = buildCookBody(lines, servings ?? preview.data.servings, skip);
    key.current ??= newIdempotencyKey();
    setBusy(true);
    setBanner(null);
    try {
      const r = await cookMeal(spaceId, preview.data.meal, body, key.current);
      await Promise.all(COOK_INVALIDATE_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey: [...queryKey] })));
      useToastStore.getState().show(r.alreadyCooked ? COOK_MSG.alreadyCooked : COOK_MSG.saved);
      router.back();
    } catch (e) {
      const kind = cookErrorKind(e);
      if (kind === 'conflict') {
        key.current = null;
        setConflict(true);
      } else setBanner(kind === 'offline' ? MSG33 : failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function reload() {
    setConflict(false);
    void preview.refetch();
  }

  const subtitle = meal ? cookSubtitle(meal, today, MEAL_SLOT_LABEL[meal.mealSlot], dayLabel(meal.date)) : '';

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.iconButton} onPress={() => router.back()}>
          <Icon name="clear" size={24} />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title}>Xác nhận đã nấu</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
        </View>
      </View>

      {preview.isError && !preview.data ? (
        <View style={styles.pad}>
          <Banner message={failureMessage(preview.error)} />
          <TextButton label="Thử lại" onPress={() => void preview.refetch()} />
        </View>
      ) : !preview.data || !ready ? (
        <ActivityIndicator style={styles.loading} color={colors.green.primary} />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.label}>Khẩu phần thực tế</Text>
                <Stepper label="khẩu phần thực tế" value={servings ?? preview.data.servings} onChange={setServings} />
              </View>
              <Text style={styles.note}>Lô có hạn dùng sớm nhất được trừ trước (FEFO).</Text>
            </View>
            {banner ? <View style={styles.padH}><Banner message={banner} /></View> : null}

            {lines.map((l, i) => {
              const issue = lineIssue(l);
              const alloc = allocateLots(l);
              const expiredAlloc = allocateExpired(l);
              return (
                <View key={l.foodId} style={styles.block}>
                  <View style={styles.titleRow}>
                    {l.optional ? (
                      <Pressable accessibilityRole="checkbox" accessibilityLabel={`${l.name} (tùy chọn)`} accessibilityState={{ checked: l.included }} hitSlop={6} onPress={() => edit(i, { included: !l.included })}>
                        <View style={[styles.box, l.included && styles.boxOn]}>{l.included ? <Icon name="check" size={16} color={colors.white} /> : null}</View>
                      </Pressable>
                    ) : null}
                    <Text style={[styles.ingredient, !l.included && styles.muted]}>{`${l.name}${l.optional ? ' (tùy chọn)' : ''} · cần ${lotQuantityLabel(l, { lotId: '', expiresOn: '', quantity: l.required })}`}</Text>
                  </View>

                  {l.included ? (
                    <View style={styles.usedRow}>
                      <Text style={styles.small}>Lượng thực dùng</Text>
                      <View style={[styles.qtyBox, errors[l.foodId] ? styles.qtyError : null]}>
                        <TextInput accessibilityLabel={`Lượng thực dùng ${l.name}`} underlineColorAndroid="transparent" keyboardType="decimal-pad" value={l.quantity} onChangeText={(t) => edit(i, { quantity: t })} style={styles.qtyInput} />
                      </View>
                      <Text style={styles.unit}>{l.displayUnitName}</Text>
                    </View>
                  ) : null}
                  {errors[l.foodId] ? <Text style={styles.error}>{errors[l.foodId]}</Text> : null}

                  {l.included
                    ? alloc.lots.map(({ lot, base }) => {
                        const n = lotExpiryNote(lot.expiresOn, today);
                        return (
                          <View key={lot.lotId} style={styles.lotRow}>
                            <View style={styles.texts}>
                              <Text style={styles.lot}>{`Lô HSD ${formatDate(lot.expiresOn).slice(0, 5)}`}</Text>
                              <Text style={[styles.lotNote, n.tone === 'warn' && styles.warn, n.tone === 'expired' && styles.expired]}>{n.text}</Text>
                            </View>
                            <Text style={styles.small}>{`trừ ${lotQuantityLabel(l, { ...lot, quantity: base })}`}</Text>
                          </View>
                        );
                      })
                    : null}
                  {l.included && alloc.overflow > 0 && !l.outside && l.short === 0 ? <Text style={[styles.note, styles.padH]}>Phần vượt bảng xem trước sẽ được trừ tiếp theo thứ tự hạn dùng.</Text> : null}

                  {l.included
                    ? l.expiredLots.map((lot) => {
                        const on = l.expiredPicked.includes(lot.lotId);
                        const n = lotExpiryNote(lot.expiresOn, today);
                        return (
                          <Pressable key={lot.lotId} accessibilityRole="checkbox" accessibilityLabel={`Dùng lô HSD ${formatDate(lot.expiresOn).slice(0, 5)} đã hết hạn`} accessibilityState={{ checked: on }} style={styles.lotRow} onPress={() => edit(i, { expiredPicked: on ? l.expiredPicked.filter((x) => x !== lot.lotId) : [...l.expiredPicked, lot.lotId] })}>
                            <View style={[styles.box, on && styles.boxOn]}>{on ? <Icon name="check" size={16} color={colors.white} /> : null}</View>
                            <View style={styles.texts}>
                              <Text style={styles.lot}>{`Lô HSD ${formatDate(lot.expiresOn).slice(0, 5)}`}</Text>
                              <Text style={[styles.lotNote, styles.expired]}>{n.text}</Text>
                            </View>
                            <Text style={styles.small}>{`trừ ${lotQuantityLabel(l, { ...lot, quantity: expiredAlloc[lot.lotId] ?? lot.quantity })}`}</Text>
                          </Pressable>
                        );
                      })
                    : null}
                  {l.included && l.expiredLots.length > 0 && issue === 'expiredOnly' ? <Text style={[styles.expiredNote]}>{COOK_MSG.expiredOnly}</Text> : null}

                  {l.included && l.short > 0 ? (
                    l.outside ? (
                      <View style={styles.outside}>
                        <Text style={styles.outsideText}>{`${shortLabel(l)} dùng nguồn ngoài tủ.`}</Text>
                        <TextButton label="Hoàn tác" onPress={() => edit(i, { outside: false })} />
                      </View>
                    ) : l.expiredPicked.length === 0 ? (
                      <View style={styles.shortBox}>
                        <View style={styles.shortRow}>
                          <Icon name="alert" size={18} color={colors.amber.dark} />
                          <Text style={styles.shortText}>{`Thiếu ${shortLabel(l)} – không có trong tủ`}</Text>
                        </View>
                        <View style={styles.shortActions}>
                          <Pressable accessibilityRole="button" accessibilityLabel={`Bỏ qua phần thiếu ${l.name}`} style={[styles.pill, styles.pillGray]} onPress={() => edit(i, { outside: true })}>
                            <Text style={styles.pillGrayText}>Bỏ qua</Text>
                          </Pressable>
                          <Pressable accessibilityRole="button" accessibilityLabel="Bổ sung tồn kho" style={[styles.pill, styles.pillGreen]} onPress={() => router.push('/pantry-add')}>
                            <Text style={styles.pillGreenText}>Bổ sung tồn kho</Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : null
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
          <BottomCtaBar>
            <Button label="Xác nhận" loading={busy} onPress={() => void submit(false)} />
            <Button label="Bỏ qua trừ kho" variant="secondary" disabled={busy} onPress={() => void submit(true)} />
          </BottomCtaBar>
        </>
      )}

      <Dialog visible={conflict} title={COOK_MSG.conflictTitle} message="Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục." primaryLabel={COOK_MSG.reload} onPrimary={reload} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 16, paddingBottom: 8 },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  loading: { marginTop: 32 },
  pad: { gap: 12, padding: 16, alignItems: 'flex-start' },
  padH: { paddingHorizontal: 16 },
  body: { paddingTop: 12, paddingBottom: 24 },
  section: { gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  note: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  block: { borderTopWidth: 1, borderTopColor: colors.gray.g02, paddingTop: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 4 },
  ingredient: { flex: 1, fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  muted: { color: colors.gray.g04 },
  usedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 16, paddingVertical: 6 },
  qtyBox: { width: 76, height: 40, borderWidth: 1, borderColor: colors.gray.g03, borderRadius: 8, justifyContent: 'center', paddingHorizontal: 10, backgroundColor: colors.white },
  qtyError: { borderColor: colors.red.primary },
  qtyInput: { textAlign: 'right', fontFamily: font.medium, fontSize: 16, color: colors.black, padding: 0 },
  unit: { minWidth: 28, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  error: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.red.dark, paddingHorizontal: 16, textAlign: 'right' },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  lotRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  texts: { flex: 1, gap: 2 },
  lot: { fontFamily: font.medium, fontSize: 15, lineHeight: 20, color: colors.black },
  lotNote: { fontFamily: font.medium, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  warn: { color: colors.amber.dark },
  expired: { color: colors.red.dark },
  expiredNote: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.red.dark, paddingLeft: 52, paddingRight: 16, paddingVertical: 6 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: colors.gray.g03, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green.primary, borderColor: colors.green.primary },
  shortBox: { marginHorizontal: 16, marginVertical: 8, padding: 12, gap: 10, borderRadius: 12, backgroundColor: colors.amber.light },
  shortRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shortText: { flex: 1, fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.amber.dark },
  shortActions: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100 },
  pillGray: { backgroundColor: colors.gray.g01 },
  pillGreen: { backgroundColor: colors.green.primary },
  pillGrayText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  pillGreenText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.white },
  outside: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginVertical: 8, paddingLeft: 12, paddingRight: 4, borderRadius: 12, backgroundColor: colors.gray.g01 },
  outsideText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, paddingVertical: 10 },
});
