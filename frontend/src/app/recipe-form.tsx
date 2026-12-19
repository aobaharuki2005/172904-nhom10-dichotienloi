import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardAwareScrollView } from '@/components/KeyboardAwareScrollView';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { DashedAddRow } from '@/components/DashedAddRow';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { MediaImage } from '@/components/MediaImage';
import { Pill } from '@/components/Pill';
import { Stepper } from '@/components/Stepper';
import { TextButton } from '@/components/TextButton';
import { uploadAvatar, validateAvatar, type PickedImage } from '@/features/account/media';
import { unitName, unitsOfSameDimension, useCatalog, useFoodDirectory } from '@/features/catalog/queries';
import { ChoiceSheet, FoodPickerSheet } from '@/features/fridge/pickers';
import { useActiveSpace } from '@/features/home/queries';
import { MEAL_SLOT_LABEL, MEAL_SLOTS, type MealSlot } from '@/features/plan/plan';
import { useInvalidateRecipes, useRecipe } from '@/features/recipes/queries';
import { createRecipe, draftToInput, EMPTY_DRAFT, hasErrors, newIngredientRow, RECIPE_MSG, recipeToDraft, updateRecipe, validateDraft, type DraftErrors, type RecipeDraft } from '@/features/recipes/recipes';
import { failureMessage, MSG33 } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC15 · 02 Tạo công thức và A1 Sửa công thức (cùng một biểu mẫu): tên, ảnh, khẩu phần chuẩn, thời gian, bữa phù hợp, nguyên liệu, các bước, ghi chú. */
export default function RecipeFormScreen() {
  const { top } = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const { spaceId } = useActiveSpace();
  const catalog = useCatalog().data;
  const directory = useFoodDirectory(spaceId);
  const existing = useRecipe(isEdit ? id : undefined);
  const invalidate = useInvalidateRecipes();

  const [draft, setDraft] = useState<RecipeDraft>(EMPTY_DRAFT);
  const [loaded, setLoaded] = useState(!isEdit);
  const [errors, setErrors] = useState<DraftErrors>({ rows: {} });
  const [image, setImage] = useState<PickedImage | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [unitFor, setUnitFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [seed, setSeed] = useState(1);

  useEffect(() => {
    if (loaded || !existing.data || !directory.data) return;
    setDraft(recipeToDraft(existing.data, Object.fromEntries(Object.entries(directory.data).map(([k, v]) => [k, v.name]))));
    setLoaded(true);
  }, [loaded, existing.data, directory.data]);

  const patch = (p: Partial<RecipeDraft>) => setDraft((d) => ({ ...d, ...p }));
  const clear = (k: 'name' | 'servings' | 'cookMinutes' | 'ingredients' | 'notes') => setErrors((e) => ({ ...e, [k]: undefined }));
  const row = (key: string, p: Partial<RecipeDraft['ingredients'][number]>) => {
    patch({ ingredients: draft.ingredients.map((r) => (r.key === key ? { ...r, ...p } : r)) });
    setErrors((e) => ({ ...e, ingredients: undefined, rows: Object.fromEntries(Object.entries(e.rows).filter(([k]) => k !== key)) }));
  };

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.8 });
    if (result.canceled) return;
    const a = result.assets[0];
    const picked: PickedImage = { uri: a.uri, mimeType: a.mimeType, fileSize: a.fileSize };
    const invalid = validateAvatar(picked);
    if (invalid) {
      setImageError(invalid.replace('Ảnh đại diện', 'Ảnh món'));
      return;
    }
    setImageError(null);
    setImage(picked);
  }

  async function save() {
    if (busy || !spaceId) return;
    const found = validateDraft(draft);
    setErrors(found);
    setBanner(null);
    if (hasErrors(found)) return;
    const input = draftToInput(draft);
    setBusy(true);
    try {
      let imageNote: string | null = null;
      if (isEdit && existing.data) {
        let imageId = existing.data.imageObjectId || undefined;
        if (image) {
          try {
            imageId = await uploadAvatar(existing.data.id, image, 'recipe');
          } catch {
            imageNote = 'Công thức đã lưu, nhưng không tải được ảnh. Thử lại ở màn sửa.';
          }
        }
        await updateRecipe(spaceId, existing.data.id, existing.data.version, { ...input, ...(imageId ? { imageObjectId: imageId } : {}) });
      } else {
        const created = await createRecipe(spaceId, input);
        if (image) {
          try {
            const objectId = await uploadAvatar(created.id, image, 'recipe');
            await updateRecipe(spaceId, created.id, created.version, { ...input, imageObjectId: objectId });
          } catch {
            imageNote = 'Công thức đã lưu, nhưng không tải được ảnh. Thử lại ở màn sửa.';
          }
        }
      }
      await invalidate();
      useToastStore.getState().show(imageNote ?? RECIPE_MSG.saved);
      router.back();
    } catch (e) {
      setBanner(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const unitRow = draft.ingredients.find((r) => r.key === unitFor);
  const unitOptions = unitRow?.unitId ? unitsOfSameDimension(catalog, unitRow.unitId) : [];

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={() => router.back()}>
          <Icon name="clear" size={24} color={colors.black} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>{isEdit ? 'Sửa công thức' : 'Tạo công thức'}</Text>
      </View>

      {!loaded ? (
        existing.isError || directory.isError ? (
          <View style={styles.content}>
            <Banner message={MSG33} />
            <TextButton label="Thử lại" onPress={() => { void existing.refetch(); void directory.refetch(); }} />
          </View>
        ) : (
          <ActivityIndicator style={styles.loading} color={colors.green.primary} />
        )
      ) : (
        <>
          <KeyboardAwareScrollView contentContainerStyle={[styles.content, contentFrame.form]} keyboardShouldPersistTaps="handled">
            {banner ? (
              <View>
                <Banner message={banner} />
                <TextButton label="Thử lại" onPress={() => void save()} />
              </View>
            ) : null}

            <View>
              <Field label="Tên món *" value={draft.name} onChangeText={(t) => { patch({ name: t }); clear('name'); }} error={errors.name} maxLength={100} />
              <Text style={styles.counter}>{`${draft.name.length}/100`}</Text>
            </View>

            <Pressable accessibilityRole="button" accessibilityLabel={image || existing.data?.imageObjectId ? 'Đổi ảnh món' : 'Thêm ảnh món'} style={styles.imageBox} onPress={() => void pickImage()}>
              {image ? (
                <Image accessibilityIgnoresInvertColors source={{ uri: image.uri }} style={styles.imageFill} resizeMode="cover" />
              ) : existing.data?.imageObjectId ? (
                <MediaImage objectId={existing.data.imageObjectId} style={styles.imageFill} iconSize={24} />
              ) : (
                <>
                  <Icon name="image" size={24} color={colors.black} />
                  <Text style={styles.imageHint}>Thêm ảnh (tối đa 5 MB)</Text>
                </>
              )}
            </Pressable>
            {imageError ? <Text style={styles.error}>{imageError}</Text> : null}

            <View style={styles.servingRow}>
              <Text style={styles.servingLabel}>Khẩu phần chuẩn *</Text>
              <Stepper label="khẩu phần chuẩn" value={draft.servings} onChange={(v) => { patch({ servings: v }); clear('servings'); }} />
            </View>
            {errors.servings ? <Text style={styles.error}>{errors.servings}</Text> : null}

            <Field label="Thời gian (phút)" value={draft.cookMinutes} onChangeText={(t) => { patch({ cookMinutes: t }); clear('cookMinutes'); }} keyboardType="number-pad" error={errors.cookMinutes} />

            <View style={styles.group}>
              <Text style={styles.groupLabel}>Bữa phù hợp</Text>
              <View style={styles.pills}>
                {MEAL_SLOTS.map((s: MealSlot) => (
                  <Pill key={s} label={MEAL_SLOT_LABEL[s]} selected={draft.mealSlot === s} onPress={() => patch({ mealSlot: draft.mealSlot === s ? '' : s })} />
                ))}
              </View>
            </View>

            <View style={styles.group}>
              <Text style={styles.section}>Nguyên liệu *</Text>
              {errors.ingredients ? <Text style={styles.error}>{errors.ingredients}</Text> : null}
              {draft.ingredients.map((r) => (
                <View key={r.key}>
                  <View style={styles.ingredient}>
                    <Text style={styles.ingredientName} numberOfLines={2}>{r.name}</Text>
                    <View style={[styles.qtyBox, errors.rows[r.key] ? styles.qtyError : null]}>
                      <TextInput
                        underlineColorAndroid="transparent"
                        accessibilityLabel={`Lượng ${r.name}`}
                        keyboardType="decimal-pad"
                        value={r.quantity}
                        onChangeText={(t) => row(r.key, { quantity: t })}
                        style={styles.qtyInput}
                      />
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Đơn vị ${r.name}`} onPress={() => setUnitFor(r.key)} hitSlop={6}>
                      <Text style={styles.unit}>{unitName(catalog, r.unitId ?? '') || 'đơn vị'}</Text>
                    </Pressable>
                    <Pill label={r.optional ? 'Tùy chọn' : 'Bắt buộc'} selected={!r.optional} accessibilityLabel={`${r.optional ? 'Tùy chọn' : 'Bắt buộc'} ${r.name}`} onPress={() => row(r.key, { optional: !r.optional })} />
                    <Pressable accessibilityRole="button" accessibilityLabel={`Xóa nguyên liệu ${r.name}`} hitSlop={6} style={styles.remove} onPress={() => patch({ ingredients: draft.ingredients.filter((x) => x.key !== r.key) })}>
                      <Icon name="clear" size={18} color={colors.gray.g04} />
                    </Pressable>
                  </View>
                  {errors.rows[r.key] ? <Text style={styles.error}>{errors.rows[r.key]}</Text> : null}
                </View>
              ))}
              <DashedAddRow label="Thêm nguyên liệu" onPress={() => setPicking(true)} />
            </View>

            <View style={styles.group}>
              <Text style={styles.section}>Các bước</Text>
              {draft.steps.map((s, i) => (
                <View key={i} style={styles.step}>
                  <View style={styles.stepNo}><Text style={styles.stepNoText}>{i + 1}</Text></View>
                  <View style={styles.stepBox}>
                    <TextInput
                      underlineColorAndroid="transparent"
                      accessibilityLabel={`Bước ${i + 1}`}
                      multiline
                      value={s}
                      onChangeText={(t) => patch({ steps: draft.steps.map((x, j) => (j === i ? t : x)) })}
                      style={styles.stepInput}
                    />
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Xóa bước ${i + 1}`} hitSlop={6} style={styles.remove} onPress={() => patch({ steps: draft.steps.filter((_, j) => j !== i) })}>
                    <Icon name="clear" size={18} color={colors.gray.g04} />
                  </Pressable>
                </View>
              ))}
              <DashedAddRow label="Thêm bước" onPress={() => patch({ steps: [...draft.steps, ''] })} />
            </View>

            <Field label="Ghi chú" value={draft.notes} onChangeText={(t) => { patch({ notes: t }); clear('notes'); }} placeholder="Ghi chú thêm (không bắt buộc)" multiline error={errors.notes} />
          </KeyboardAwareScrollView>

          <BottomCtaBar>
            <Button label="Lưu" loading={busy} onPress={() => void save()} />
          </BottomCtaBar>
        </>
      )}

      <FoodPickerSheet
        visible={picking}
        spaceId={spaceId}
        initialQuery=""
        onClose={() => setPicking(false)}
        onPick={(food) => {
          setPicking(false);
          if (draft.ingredients.some((r) => r.foodId === food.id)) return;
          setSeed((n) => n + 1);
          patch({ ingredients: [...draft.ingredients, { ...newIngredientRow(seed), foodId: food.id, name: food.name, unitId: food.unitId }] });
          setErrors((e) => ({ ...e, ingredients: undefined }));
        }}
      />
      <ChoiceSheet
        visible={!!unitFor}
        title="Đơn vị"
        options={unitOptions.map((u) => ({ id: u.id, label: u.name }))}
        selectedId={unitRow?.unitId}
        onSelect={(uid) => { if (unitFor) row(unitFor, { unitId: uid }); setUnitFor(null); }}
        onClose={() => setUnitFor(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 16, paddingBottom: 8 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  loading: { marginTop: 32 },
  content: { gap: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  counter: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04, marginTop: 4 },
  imageBox: { height: 120, borderRadius: 12, backgroundColor: colors.gray.g02, alignItems: 'center', justifyContent: 'center', gap: 4, overflow: 'hidden' },
  imageFill: { width: '100%', height: '100%' },
  imageHint: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
  servingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  servingLabel: { flex: 1, fontFamily: font.medium, fontSize: 14, color: colors.black },
  group: { gap: 8 },
  groupLabel: { fontFamily: font.medium, fontSize: 14, color: colors.black },
  pills: { flexDirection: 'row', gap: 8 },
  section: { fontFamily: font.semibold, fontSize: 16, color: colors.black },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  ingredientName: { flex: 1, fontFamily: font.medium, fontSize: 14, color: colors.black },
  qtyBox: { width: 76, height: 40, borderRadius: 8, borderWidth: 1, borderColor: colors.gray.g03, backgroundColor: colors.white, paddingHorizontal: 10, justifyContent: 'center' },
  qtyError: { borderColor: colors.red.primary, borderWidth: 1.5 },
  qtyInput: { padding: 0, textAlign: 'right', fontFamily: font.medium, fontSize: 16, color: colors.black },
  unit: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, minWidth: 28 },
  remove: { width: 28, height: 40, alignItems: 'center', justifyContent: 'center' },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepNo: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.green.light, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  stepNoText: { fontFamily: font.semibold, fontSize: 13, color: colors.green.dark },
  stepBox: { flex: 1, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  stepInput: { padding: 0, paddingVertical: 8, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.black },
  error: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.red.dark },
});
