import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { KeyboardAwareScrollView } from '@/components/KeyboardAwareScrollView';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { DashedAddRow } from '@/components/DashedAddRow';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Pill } from '@/components/Pill';
import { SearchInput } from '@/components/SearchInput';
import { Stepper } from '@/components/Stepper';
import { SubHeader } from '@/components/SubHeader';
import { TextButton } from '@/components/TextButton';
import { createAdminTemplate, deleteAdminTemplate, updateAdminTemplate } from '@/features/admin/admin';
import { catalogErrorMessage } from '@/features/admin/catalog';
import { useAdminFoods, useAdminTemplates, useAdminUnits } from '@/features/admin/queries';
import { TEMPLATE_STATUSES, templateBody, templateFoodOptions, templateToDraft, unitOptionsFor, type TemplateStatus } from '@/features/admin/templates';
import { ChoiceSheet } from '@/features/fridge/pickers';
import { MEAL_SLOT_LABEL, MEAL_SLOTS, type MealSlot } from '@/features/plan/plan';
import { EMPTY_DRAFT, hasErrors, newIngredientRow, validateDraft, type DraftErrors, type RecipeDraft } from '@/features/recipes/recipes';
import { MSG10 } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC23 · biến thể C (C3, C4): biểu mẫu công thức mẫu theo UC15 (BR17) kèm trạng thái Nháp/Công bố/Đã ẩn; nguyên liệu chỉ là thực phẩm dùng chung. */
export default function AdminTemplateForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const templates = useAdminTemplates();
  const foods = useAdminFoods();
  const units = useAdminUnits();
  const template = templates.data?.find((t) => t.id === id);
  const qc = useQueryClient();
  const show = useToastStore((s) => s.show);

  const [draft, setDraft] = useState<RecipeDraft>(EMPTY_DRAFT);
  const [status, setStatus] = useState<TemplateStatus>('draft');
  const [loaded, setLoaded] = useState(!isEdit);
  const [errors, setErrors] = useState<DraftErrors>({ rows: {} });
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [foodQ, setFoodQ] = useState('');
  const [unitFor, setUnitFor] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [seed, setSeed] = useState(1);

  useEffect(() => {
    if (!loaded && template && foods.data) {
      setDraft(templateToDraft(template, foods.data));
      setStatus(template.status as TemplateStatus);
      setLoaded(true);
    }
  }, [loaded, template, foods.data]);

  const patch = (p: Partial<RecipeDraft>) => setDraft((d) => ({ ...d, ...p }));
  const row = (key: string, p: Partial<RecipeDraft['ingredients'][number]>) => {
    patch({ ingredients: draft.ingredients.map((r) => (r.key === key ? { ...r, ...p } : r)) });
    setErrors((e) => ({ ...e, ingredients: undefined, rows: Object.fromEntries(Object.entries(e.rows).filter(([k]) => k !== key)) }));
  };

  const finish = async () => {
    await qc.invalidateQueries({ queryKey: ['admin', 'templates'] });
    await qc.invalidateQueries({ queryKey: ['recipes'] });
    show(MSG10);
    router.back();
  };

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setBanner(null);
    try {
      await fn();
      await finish();
    } catch (e) {
      setBanner(catalogErrorMessage(e, 'Tên công thức', 'Dữ liệu công thức không hợp lệ: kiểm tra lại nguyên liệu (chỉ dùng thực phẩm dùng chung).'));
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const found = validateDraft(draft);
    setErrors(found);
    setBanner(null);
    if (hasErrors(found)) return;
    const body = templateBody(draft, status);
    void run(() => (isEdit && template ? updateAdminTemplate(template.id, body, template.version) : createAdminTemplate(body)));
  };

  if (isEdit && !template) {
    return <View style={styles.root}><SubHeader title="Sửa công thức mẫu" /></View>;
  }

  const unitRow = draft.ingredients.find((r) => r.key === unitFor);
  const unitOptions = unitOptionsFor(units.data ?? [], unitRow?.unitId ?? null);
  const unitName = (uid: string | null) => units.data?.find((u) => u.id === uid)?.name ?? 'đơn vị';

  return (
    <View style={styles.root}>
      <SubHeader title={isEdit ? 'Sửa công thức mẫu' : 'Thêm công thức mẫu'} subtitle={isEdit ? template?.name : 'Danh mục dùng chung'} />
      <KeyboardAwareScrollView contentContainerStyle={[styles.body, contentFrame.form]} keyboardShouldPersistTaps="handled">
        {banner ? <Banner message={banner} /> : null}
        <Field label="Tên món *" value={draft.name} onChangeText={(t) => { patch({ name: t }); setErrors((e) => ({ ...e, name: undefined })); }} error={errors.name} maxLength={100} />

        <View style={styles.servingRow}>
          <Text style={styles.label}>Khẩu phần chuẩn *</Text>
          <Stepper label="khẩu phần chuẩn" value={draft.servings} onChange={(v) => { patch({ servings: v }); setErrors((e) => ({ ...e, servings: undefined })); }} />
        </View>
        {errors.servings ? <Text style={styles.error}>{errors.servings}</Text> : null}

        <Field label="Thời gian (phút)" value={draft.cookMinutes} onChangeText={(t) => { patch({ cookMinutes: t }); setErrors((e) => ({ ...e, cookMinutes: undefined })); }} keyboardType="number-pad" error={errors.cookMinutes} />

        <View style={styles.group}>
          <Text style={styles.label}>Bữa phù hợp</Text>
          <View style={styles.pills}>
            {MEAL_SLOTS.map((s: MealSlot) => (
              <Pill key={s} label={MEAL_SLOT_LABEL[s]} selected={draft.mealSlot === s} onPress={() => patch({ mealSlot: draft.mealSlot === s ? '' : s })} />
            ))}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>Trạng thái</Text>
          <View style={styles.pills}>
            {TEMPLATE_STATUSES.map((s) => (
              <Pill key={s.key} label={s.label} selected={status === s.key} onPress={() => setStatus(s.key)} />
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
                  <Text style={styles.unit}>{unitName(r.unitId)}</Text>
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

        <Field label="Ghi chú" value={draft.notes} onChangeText={(t) => { patch({ notes: t }); setErrors((e) => ({ ...e, notes: undefined })); }} placeholder="Ghi chú thêm (không bắt buộc)" multiline error={errors.notes} />
      </KeyboardAwareScrollView>

      <BottomCtaBar>
        <Button label="Lưu" loading={busy} onPress={save} />
        {isEdit ? <TextButton label="Xóa công thức mẫu" disabled={busy} onPress={() => setConfirmDelete(true)} /> : null}
      </BottomCtaBar>

      <BottomSheet visible={picking} title="Chọn thực phẩm" subtitle="Thực phẩm dùng chung" onClose={() => setPicking(false)}>
        <View style={styles.sheetBody}>
          <SearchInput value={foodQ} onChangeText={setFoodQ} placeholder="Tìm thực phẩm dùng chung" />
          {templateFoodOptions(foods.data ?? [], foodQ).slice(0, 40).map((f) => (
            <Pressable
              key={f.id}
              accessibilityRole="button"
              accessibilityLabel={f.name}
              style={styles.target}
              onPress={() => {
                setPicking(false);
                setFoodQ('');
                if (draft.ingredients.some((r) => r.foodId === f.id)) return;
                setSeed((n) => n + 1);
                patch({ ingredients: [...draft.ingredients, { ...newIngredientRow(seed), foodId: f.id, name: f.name, unitId: f.default_unit_id }] });
                setErrors((e) => ({ ...e, ingredients: undefined }));
              }}
            >
              <Text style={styles.targetText}>{f.name}</Text>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
      <ChoiceSheet
        visible={!!unitFor}
        title="Đơn vị"
        options={unitOptions.map((u) => ({ id: u.id, label: u.name }))}
        selectedId={unitRow?.unitId}
        onSelect={(uid) => { if (unitFor) row(unitFor, { unitId: uid }); setUnitFor(null); }}
        onClose={() => setUnitFor(null)}
      />
      <Dialog
        visible={confirmDelete}
        tone="danger"
        title="Xóa công thức mẫu?"
        message={`Bạn có chắc chắn muốn xóa công thức mẫu ${template?.name ?? ''}? Bản đã sao chép về bộ sưu tập của người dùng không bị ảnh hưởng.`}
        primaryLabel="Xóa"
        onPrimary={() => { setConfirmDelete(false); void run(() => deleteAdminTemplate(template!.id)); }}
        secondaryLabel="Hủy"
        onSecondary={() => setConfirmDelete(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  servingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { flex: 1, fontFamily: font.medium, fontSize: 14, color: colors.black },
  group: { gap: 8 },
  pills: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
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
  sheetBody: { gap: 8, paddingHorizontal: 16 },
  target: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  targetText: { fontFamily: font.medium, fontSize: 16, color: colors.black },
});
