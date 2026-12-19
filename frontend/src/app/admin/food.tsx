import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { KeyboardAwareScrollView } from '@/components/KeyboardAwareScrollView';
import { SearchInput } from '@/components/SearchInput';
import { SubHeader } from '@/components/SubHeader';
import { TextButton } from '@/components/TextButton';
import { createAdminFood, deleteAdminFood, reviewAdminFood, updateAdminFood } from '@/features/admin/admin';
import { MSG22, catalogErrorMessage, catalogFailure } from '@/features/admin/catalog';
import { LOCATIONS, LOCATION_LABEL, foodBody, hasFoodErrors, mergeTargets, validateFood, type FoodErrors, type FoodForm } from '@/features/admin/foods';
import { useAdminCategories, useAdminFoods, useAdminUnits } from '@/features/admin/queries';
import { ChoiceSheet, SelectBox } from '@/features/fridge/pickers';
import type { StorageLocation } from '@/features/fridge/status';
import { MSG10 } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Picker = 'category' | 'unit' | 'location' | null;

/** UC23 · Thực phẩm dùng chung (thêm, sửa, ngừng sử dụng, xóa) và duyệt hoặc gộp thực phẩm riêng của nhóm chờ duyệt (D11). */
export default function AdminFoodForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const foods = useAdminFoods();
  const categories = useAdminCategories();
  const units = useAdminUnits();
  const food = foods.data?.find((f) => f.id === id);
  const qc = useQueryClient();
  const show = useToastStore((s) => s.show);

  const [form, setForm] = useState<FoodForm>({ name: '', categoryId: '', unitId: '', location: 'pantry_shelf', shelfDays: '' });
  const [loaded, setLoaded] = useState(!isEdit);
  const [errors, setErrors] = useState<FoodErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState<Picker>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergeQ, setMergeQ] = useState('');

  useEffect(() => {
    if (!loaded && food) {
      setForm({ name: food.name, categoryId: food.category_id, unitId: food.default_unit_id, location: (LOCATIONS.includes(food.default_location as StorageLocation) ? food.default_location : 'pantry_shelf') as StorageLocation, shelfDays: '' });
      setLoaded(true);
    }
  }, [loaded, food]);

  const patch = (p: Partial<FoodForm>) => {
    setForm((f) => ({ ...f, ...p }));
    setErrors({});
  };

  const finish = async () => {
    await qc.invalidateQueries({ queryKey: ['admin', 'foods'] });
    show(MSG10);
    router.back();
  };

  const run = async (fn: () => Promise<unknown>, onFail?: (e: unknown) => boolean) => {
    setBusy(true);
    setBanner(null);
    try {
      await fn();
      await finish();
    } catch (e) {
      if (onFail?.(e)) return;
      const msg = catalogErrorMessage(e, 'Tên thực phẩm');
      if (catalogFailure(e) === 'duplicate') setErrors({ name: msg });
      else setBanner(msg);
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const found = validateFood(form);
    setErrors(found);
    if (hasFoodErrors(found)) return;
    void run(() => (isEdit && food ? updateAdminFood(food.id, foodBody(form, food.status === 'inactive' ? 'inactive' : 'active'), food.version) : createAdminFood(foodBody(form))));
  };

  if (isEdit && !food) {
    return <View style={styles.root}><SubHeader title="Sửa thực phẩm" /></View>;
  }

  const pending = food?.status === 'pending_review';
  const inactive = food?.status === 'inactive';
  const categoryName = categories.data?.find((c) => c.id === form.categoryId)?.name;
  const unitName = units.data?.find((u) => u.id === form.unitId)?.name;

  return (
    <View style={styles.root}>
      <SubHeader title={isEdit ? 'Sửa thực phẩm' : 'Thêm thực phẩm'} subtitle={isEdit ? food?.name : 'Danh mục dùng chung'} />
      <KeyboardAwareScrollView contentContainerStyle={[styles.body, contentFrame.form]} keyboardShouldPersistTaps="handled">
        {banner ? <Banner message={banner} /> : null}
        {pending ? <Banner tone="warning" message="Thực phẩm riêng của nhóm đang chờ duyệt. Duyệt để dùng chung, hoặc gộp vào thực phẩm dùng chung có sẵn." /> : null}
        <Field label="Tên thực phẩm *" value={form.name} onChangeText={(t) => patch({ name: t })} error={errors.name} maxLength={100} />
        <SelectBox label="Loại mặt hàng *" value={categoryName} error={errors.categoryId} onPress={() => setPicker('category')} />
        <SelectBox label="Đơn vị mặc định *" value={unitName} error={errors.unitId} onPress={() => setPicker('unit')} />
        <SelectBox label="Vị trí lưu trữ mặc định" value={LOCATION_LABEL[form.location]} onPress={() => setPicker('location')} />
        {!isEdit ? (
          <Field
            label="Hạn dùng gợi ý (ngày)"
            value={form.shelfDays}
            onChangeText={(t) => patch({ shelfDays: t })}
            keyboardType="number-pad"
            error={errors.shelfDays}
            hint="Không bắt buộc; áp dụng cho vị trí mặc định (BR11)"
          />
        ) : null}
      </KeyboardAwareScrollView>
      <BottomCtaBar>
        {pending && food ? (
          <>
            <Button label="Duyệt thành thực phẩm dùng chung" loading={busy} onPress={() => void run(() => reviewAdminFood(food.id, 'approve'))} />
            <Button label="Gộp vào thực phẩm có sẵn" variant="secondary" disabled={busy} onPress={() => setMergeOpen(true)} />
          </>
        ) : (
          <Button label="Lưu" loading={busy} onPress={save} />
        )}
        {isEdit && food && !pending ? (
          <>
            <Button
              label={inactive ? 'Dùng lại' : 'Ngừng sử dụng'}
              variant="secondary"
              disabled={busy}
              onPress={() => void run(() => updateAdminFood(food.id, foodBody(form, inactive ? 'active' : 'inactive'), food.version))}
            />
            <TextButton label="Xóa thực phẩm" disabled={busy} onPress={() => setConfirmDelete(true)} />
          </>
        ) : null}
      </BottomCtaBar>

      <ChoiceSheet
        visible={picker === 'category'}
        title="Loại mặt hàng"
        options={(categories.data ?? []).filter((c) => c.active || c.id === form.categoryId).map((c) => ({ id: c.id, label: c.name }))}
        selectedId={form.categoryId}
        onSelect={(v) => { patch({ categoryId: v }); setPicker(null); }}
        onClose={() => setPicker(null)}
      />
      <ChoiceSheet
        visible={picker === 'unit'}
        title="Đơn vị mặc định"
        options={(units.data ?? []).filter((u) => u.active || u.id === form.unitId).map((u) => ({ id: u.id, label: u.name }))}
        selectedId={form.unitId}
        onSelect={(v) => { patch({ unitId: v }); setPicker(null); }}
        onClose={() => setPicker(null)}
      />
      <ChoiceSheet
        visible={picker === 'location'}
        title="Vị trí lưu trữ mặc định"
        options={LOCATIONS.map((l) => ({ id: l, label: LOCATION_LABEL[l] }))}
        selectedId={form.location}
        onSelect={(v) => { patch({ location: v as StorageLocation }); setPicker(null); }}
        onClose={() => setPicker(null)}
      />

      <BottomSheet visible={mergeOpen} title="Gộp vào thực phẩm có sẵn" subtitle={food ? `Gộp "${food.name}" vào một thực phẩm dùng chung` : undefined} onClose={() => setMergeOpen(false)}>
        <View style={styles.sheetBody}>
          <SearchInput value={mergeQ} onChangeText={setMergeQ} placeholder="Tìm thực phẩm dùng chung" />
          {food ? mergeTargets(foods.data ?? [], food.id, mergeQ).slice(0, 30).map((t) => (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              accessibilityLabel={`Gộp vào ${t.name}`}
              style={styles.target}
              onPress={() => {
                setMergeOpen(false);
                void run(() => reviewAdminFood(food.id, 'merge', t.id));
              }}
            >
              <Text style={styles.targetText}>{t.name}</Text>
            </Pressable>
          )) : null}
        </View>
      </BottomSheet>

      <Dialog
        visible={confirmDelete}
        tone="danger"
        title="Xóa thực phẩm?"
        message={`Bạn có chắc chắn muốn xóa thực phẩm ${food?.name ?? ''}? Thực phẩm đã được dùng sẽ chuyển sang Ngừng sử dụng.`}
        primaryLabel="Xóa"
        onPrimary={() => {
          setConfirmDelete(false);
          void run(() => deleteAdminFood(food!.id), (e) => {
            if (catalogFailure(e) === 'inUse') {
              setBanner(MSG22);
              return true;
            }
            return false;
          });
        }}
        secondaryLabel="Hủy"
        onSecondary={() => setConfirmDelete(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  sheetBody: { gap: 8, paddingHorizontal: 16 },
  target: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  targetText: { fontFamily: font.medium, fontSize: 16, color: colors.black },
});
