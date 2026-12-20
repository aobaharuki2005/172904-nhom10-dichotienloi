import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { newIdempotencyKey } from '@/api';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Icon } from '@/components/Icon';
import { ChoiceSheet } from '@/features/fridge/pickers';
import { MediaImage } from '@/components/MediaImage';
import { Stepper } from '@/components/Stepper';
import { StatusChip } from '@/components/StatusChip';
import { TextButton } from '@/components/TextButton';
import { CookingCoach } from '@/features/cooking/CookingCoach';
import { useFoodDirectory } from '@/features/catalog/queries';
import { useCatalog } from '@/features/catalog/queries';
import { daysLeft, expiryPhrase } from '@/features/fridge/fridge';
import { useExpiringLots } from '@/features/fridge/queries';
import { useActiveSpace } from '@/features/home/queries';
import { MissingSheet } from '@/features/recipes/MissingSheet';
import { AddToPlanSheet } from '@/features/plan/AddToPlanSheet';
import { useMeals } from '@/features/plan/queries';
import { addMeal, cookableMeals, dayLabel, MEAL_SLOT_LABEL } from '@/features/plan/plan';
import { useFavoriteIds, useInvalidateRecipes, useRecipe } from '@/features/recipes/queries';
import { copyRecipe, deleteRecipe, ingredientViews, RECIPE_MSG, recipeSubtitle, setFavorite, type IngredientView } from '@/features/recipes/recipes';
import { addDays, formatVnd, todayVn } from '@/features/shared/format';
import { backOrReplace } from '@/features/shared/navigation';
import { failureMessage, MSG33 } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { contentFrame, useContentLayout } from '@/theme/contentLayout';
import { colors, type Tone } from '@/theme/colors';
import { font } from '@/theme/typography';

const CHIP: Record<IngredientView['state'], { label: string; tone: Tone }> = {
  enough: { label: 'Đủ', tone: 'green' },
  short: { label: '', tone: 'amber' },
  none: { label: 'Không có', tone: 'red' },
  unknown: { label: 'Không xác định', tone: 'gray' },
};

/** UC16 · 01 Chi tiết công thức: khẩu phần, đối chiếu nguyên liệu với tủ, các bước nấu, thêm vào lịch; menu Sửa/Xóa (UC15) hoặc Sao chép công thức mẫu. */
export default function RecipeDetailScreen() {
  const { expanded } = useContentLayout();
  const { top } = useSafeAreaInsets();
  const { id, guide } = useLocalSearchParams<{ id: string; guide?: string }>();
  const { spaceId } = useActiveSpace();
  const catalog = useCatalog().data;
  const directory = useFoodDirectory(spaceId).data;
  const invalidate = useInvalidateRecipes();
  const [servings, setServings] = useState<number | null>(null);
  const recipe = useRecipe(id, servings ?? undefined);
  const favorites = useFavoriteIds();
  const expiring = useExpiringLots();
  const meals = useMeals(addDays(todayVn(), -28), addDays(todayVn(), 28));
  const [pickingMeal, setPickingMeal] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [adding, setAdding] = useState(false);
  const [startCooking, setStartCooking] = useState(false);
  const [startingCook, setStartingCook] = useState(false);
  const cookRequest = useRef<{ payload: string; key: string } | null>(null);
  const cookPending = useRef(false);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [favOverride, setFavOverride] = useState<boolean | null>(null);

  const r = recipe.data;
  useEffect(() => {
    if (r && servings === null) setServings(r.servings);
  }, [r, servings]);

  const isTemplate = r?.kind === 'template';
  const favorite = favOverride ?? (!!r && favorites.ids.has(r.id));
  const views = r ? ingredientViews(r, catalog) : [];
  const plannedCount = (meals.data ?? []).filter((m) => m.recipeId === id && m.status === 'planned').length;
  const today = todayVn();

  function expiringNote(foodId: string): string | null {
    const lot = (expiring.data?.lots ?? []).filter((l) => l.foodId === foodId && l.expiryState === 'expiring').sort((a, b) => (a.expiresOn < b.expiresOn ? -1 : 1))[0];
    if (!lot) return null;
    const phrase = expiryPhrase(daysLeft(lot.expiresOn, today));
    return `Sắp hết hạn · ${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`;
  }

  const cookable = cookableMeals(meals.data ?? [], id, today);

  function cook(mealId: string) {
    setPickingMeal(false);
    router.push({ pathname: '/cook', params: { mealId } });
  }

  async function addTodayAndCook() {
    if (!r || !spaceId || cookPending.current) return;
    const body = { recipeId: r.id, date: today, mealSlot: r.mealSlot || 'dinner' as const, servings: servings ?? r.servings };
    const payload = JSON.stringify([spaceId, body]);
    if (cookRequest.current?.payload !== payload) cookRequest.current = { payload, key: newIdempotencyKey() };
    cookPending.current = true;
    setStartingCook(true);
    try {
      const meal = await addMeal(spaceId, body, cookRequest.current.key);
      cookRequest.current = null;
      setStartCooking(false);
      await invalidate();
      cook(meal.id);
    } catch (e) {
      useToastStore.getState().show(failureMessage(e));
    } finally {
      cookPending.current = false;
      setStartingCook(false);
    }
  }

  async function toggleFavorite() {
    if (!r) return;
    const next = !favorite;
    setFavOverride(next);
    try {
      await setFavorite(r.id, next);
      await invalidate();
      useToastStore.getState().show(RECIPE_MSG.saved);
    } catch (e) {
      useToastStore.getState().show(failureMessage(e));
    } finally {
      setFavOverride(null);
    }
  }

  async function remove() {
    if (!spaceId || !r || busy) return;
    setBusy(true);
    try {
      await deleteRecipe(spaceId, r.id);
      await invalidate();
      setConfirmDelete(false);
      useToastStore.getState().show(RECIPE_MSG.saved);
      backOrReplace('/(app)/recipes');
    } catch (e) {
      setConfirmDelete(false);
      useToastStore.getState().show(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!spaceId || !r || busy) return;
    setBusy(true);
    try {
      const created = await copyRecipe(spaceId, r.id);
      await invalidate();
      useToastStore.getState().show(RECIPE_MSG.saved);
      router.replace({ pathname: '/recipe-form', params: { id: created.id } });
    } catch (e) {
      useToastStore.getState().show(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      {recipe.isError && !r ? (
        <View style={[styles.errorBox, { paddingTop: top + 16 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.roundBack} onPress={() => backOrReplace('/(app)/recipes')}>
            <Icon name="chevronLeft" size={20} />
          </Pressable>
          <Banner message={MSG33} />
          <TextButton label="Thử lại" onPress={() => void recipe.refetch()} />
        </View>
      ) : !r ? (
        <ActivityIndicator style={{ marginTop: top + 48 }} color={colors.green.primary} />
      ) : (
        <>
          <ScrollView contentContainerStyle={[styles.scroll, contentFrame.form, expanded && contentFrame.expanded]}>
            <View>
              <MediaImage objectId={r.imageObjectId} iconSize={48} style={{ height: 200 + top }} />
              <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={[styles.round, { top: top + 12, left: 16 }]} onPress={() => backOrReplace('/(app)/recipes')}>
                <Icon name="chevronLeft" size={20} />
              </Pressable>
              {!isTemplate ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Thao tác công thức" style={[styles.round, { top: top + 12, right: 60 }]} onPress={() => setMenu(true)}>
                  <Icon name="more" size={20} />
                </Pressable>
              ) : null}
              <Pressable accessibilityRole="button" accessibilityLabel={favorite ? 'Bỏ yêu thích' : 'Yêu thích'} accessibilityState={{ selected: favorite }} style={[styles.round, { top: top + 12, right: 16 }]} onPress={() => void toggleFavorite()}>
                <Icon name="heart" size={20} color={favorite ? colors.red.primary : colors.black} fill={favorite ? colors.red.primary : undefined} />
              </Pressable>
            </View>

            <View style={styles.info}>
              <Text accessibilityRole="header" style={styles.title}>{r.name}</Text>
              <Text style={styles.subtitle}>{recipeSubtitle(r)}</Text>
              {isTemplate ? <StatusChip label="Công thức mẫu" tone="gray" /> : null}
              {r.estimatedCost ? (
                <View style={styles.cost}>
                  <Text style={styles.costValue}>{`Ước tính ${formatVnd(r.estimatedCost.perServing)}/phần · ${formatVnd(r.estimatedCost.total)} cho ${servings ?? r.servings} khẩu phần`}</Text>
                  <Text style={styles.costNote}>{`Giá tham khảo theo bảng giá nội bộ, không phải giá thực tế.${r.estimatedCost.pricedLines < r.estimatedCost.totalLines ? ` Đã tính ${r.estimatedCost.pricedLines}/${r.estimatedCost.totalLines} nguyên liệu có giá.` : ''}`}</Text>
                </View>
              ) : null}
              <View style={styles.servingRow}>
                <Text style={styles.servingLabel}>Khẩu phần</Text>
                <Stepper label="khẩu phần" value={servings ?? r.servings} onChange={setServings} />
              </View>

              <Text style={styles.section}>Nguyên liệu</Text>
              {recipe.isError ? <Banner message={MSG33} /> : null}
              <View>
                {r.ingredients.map((ing, i) => {
                  const v = views[i];
                  const note = expiringNote(ing.foodId);
                  const chip = v.state === 'short' ? { label: v.shortLabel, tone: 'amber' as Tone } : CHIP[v.state];
                  const name = directory?.[ing.foodId]?.name ?? '';
                  return (
                    <View key={`${ing.foodId}-${i}`} style={styles.ingredient}>
                      <View style={styles.ingredientText}>
                        <Text style={styles.ingredientName} numberOfLines={1}>{ing.optional ? `${name} (tùy chọn)` : name}</Text>
                        {note ? <Text style={styles.note}>{note}</Text> : null}
                      </View>
                      <Text style={styles.qty}>{v.required}</Text>
                      <StatusChip label={chip.label} tone={chip.tone} />
                    </View>
                  );
                })}
              </View>

              {r.steps && r.steps.length > 0 ? (
                <View style={styles.steps}>
                  <Text style={styles.section}>Các bước nấu</Text>
                  {r.steps.map((s, i) => (
                    <View key={i} style={styles.step}>
                      <View style={styles.stepNo}><Text style={styles.stepNoText}>{i + 1}</Text></View>
                      <Text style={styles.stepText}>{s}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              <CookingCoach key={`${r.id}:${guide ?? ''}`} initiallyOpen={guide === '1'} recipe={{
                name: r.name,
                steps: r.steps,
                ingredients: (r.ingredients ?? []).map((ingredient, index) => ({
                  foodId: ingredient.foodId,
                  name: directory?.[ingredient.foodId]?.name ?? '',
                  amount: views[index]?.required,
                })),
              }} />
              {r.notes ? <Text style={styles.notes}>{r.notes}</Text> : null}
            </View>
          </ScrollView>

          <BottomCtaBar>
            <Button label="Thêm phần thiếu vào danh sách mua sắm" onPress={() => setMissing(true)} />
            {isTemplate ? <Button label="Sao chép thành bản riêng" loading={busy} onPress={() => void copy()} /> : null}
            <View style={styles.pair}>
              <View style={styles.half}><Button label="Thêm vào lịch" variant="secondary" onPress={() => setAdding(true)} /></View>
              <View style={styles.half}><Button label="Đã nấu" variant="secondary" disabled={meals.isLoading} onPress={() => { if (cookable.length === 1) cook(cookable[0].id); else if (cookable.length > 1) setPickingMeal(true); else setStartCooking(true); }} /></View>
            </View>
            {cookable.length === 0 && !meals.isLoading && !meals.isError ? <Text style={styles.hint}>Có thể thêm món vào hôm nay khi xác nhận đã nấu.</Text> : null}
          </BottomCtaBar>

          <BottomSheet visible={menu} title={r.name} onClose={() => setMenu(false)}>
            <MenuRow label="Sửa" onPress={() => { setMenu(false); router.push({ pathname: '/recipe-form', params: { id: r.id } }); }} />
            <MenuRow label="Xóa" danger onPress={() => { setMenu(false); setConfirmDelete(true); }} />
          </BottomSheet>
          <Dialog
            visible={confirmDelete}
            title={RECIPE_MSG.deleteTitle}
            message={RECIPE_MSG.deleteMessage(r.name, plannedCount)}
            primaryLabel="Xóa"
            tone="danger"
            primaryLoading={busy}
            onPrimary={() => void remove()}
            secondaryLabel="Hủy"
            onSecondary={() => setConfirmDelete(false)}
          />
          <Dialog
            visible={startCooking}
            title="Xác nhận món nấu hôm nay?"
            message={`Thêm ${r.name} vào lịch hôm nay cho ${servings ?? r.servings} khẩu phần, sau đó kiểm tra lượng cần trừ.`}
            primaryLabel="Tiếp tục"
            primaryLoading={startingCook}
            onPrimary={() => void addTodayAndCook()}
            secondaryLabel="Hủy"
            onSecondary={() => setStartCooking(false)}
          />
          <ChoiceSheet visible={pickingMeal} title="Chọn món đã nấu" options={cookable.map((m) => ({ id: m.id, label: `${MEAL_SLOT_LABEL[m.mealSlot]} ${dayLabel(m.date)} · ${m.servings} khẩu phần` }))} onSelect={cook} onClose={() => setPickingMeal(false)} />
          <MissingSheet visible={missing} recipe={r} servings={servings ?? r.servings} names={Object.fromEntries(r.ingredients.map((i) => [i.foodId, directory?.[i.foodId]?.name ?? '']))} onClose={() => setMissing(false)} />
          <AddToPlanSheet visible={adding} recipe={{ id: r.id, name: r.name, mealSlot: r.mealSlot || undefined }} onClose={() => setAdding(false)} />
        </>
      )}
    </View>
  );
}

function MenuRow({ label, danger, onPress }: { label: string; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]} onPress={onPress}>
      <Text style={[styles.menuText, danger && styles.menuDanger]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  errorBox: { padding: 16, gap: 12 },
  roundBack: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: 24 },
  round: { position: 'absolute', width: 36, height: 36, borderRadius: 18, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  info: { gap: 12, paddingTop: 16, paddingHorizontal: 16 },
  title: { fontFamily: font.semibold, fontSize: 24, lineHeight: 32, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  cost: { gap: 2 },
  costValue: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.green.dark },
  costNote: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  servingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  servingLabel: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  section: { fontFamily: font.semibold, fontSize: 18, lineHeight: 26, color: colors.black },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  ingredientText: { flex: 1, gap: 2 },
  ingredientName: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  note: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.amber.dark },
  qty: { fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: colors.gray.g04 },
  steps: { gap: 10 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepNo: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.green.light, alignItems: 'center', justifyContent: 'center' },
  stepNoText: { fontFamily: font.semibold, fontSize: 13, color: colors.green.dark },
  stepText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.black },
  notes: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  pair: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  hint: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  menuRow: { height: 52, justifyContent: 'center', paddingHorizontal: 16 },
  pressed: { backgroundColor: colors.gray.g01 },
  menuText: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  menuDanger: { color: colors.red.dark },
});
