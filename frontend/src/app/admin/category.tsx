import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { SubHeader } from '@/components/SubHeader';
import { TextButton } from '@/components/TextButton';
import { createAdminCategory, deleteAdminCategory, updateAdminCategory } from '@/features/admin/admin';
import { MSG22, catalogErrorMessage, catalogFailure, validateName } from '@/features/admin/catalog';
import { useAdminCategories } from '@/features/admin/queries';
import { MSG10 } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';

const FIELD = 'Tên loại';

/** UC23 · 03 Sửa loại mặt hàng (và thêm mới): tên duy nhất (BR22), "Lưu", "Ngừng sử dụng"/"Dùng lại", "Xóa" (đang dùng → MSG22). */
export default function AdminCategoryForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const categories = useAdminCategories();
  const category = categories.data?.find((c) => c.id === id);
  const qc = useQueryClient();
  const show = useToastStore((s) => s.show);

  const [name, setName] = useState('');
  const [loaded, setLoaded] = useState(!isEdit);
  const [error, setError] = useState<string | undefined>();
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [inUse, setInUse] = useState(false);

  useEffect(() => {
    if (!loaded && category) {
      setName(category.name);
      setLoaded(true);
    }
  }, [loaded, category]);

  const done = async () => {
    await qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
    show(MSG10);
    router.back();
  };

  const run = async (fn: () => Promise<void>, onFail?: (e: unknown) => boolean) => {
    setBusy(true);
    setBanner(null);
    try {
      await fn();
      await done();
    } catch (e) {
      if (onFail?.(e)) return;
      const msg = catalogErrorMessage(e, FIELD);
      if (catalogFailure(e) === 'duplicate') setError(msg);
      else setBanner(msg);
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const err = validateName(FIELD, name);
    setError(err ?? undefined);
    if (err) return;
    const t = name.trim();
    void run(() => (isEdit ? updateAdminCategory(id!, { name: t, active: category?.active ?? true }) : createAdminCategory(t).then(() => undefined)));
  };

  if (isEdit && !category) {
    return (
      <View style={styles.root}>
        <SubHeader title="Sửa loại mặt hàng" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <SubHeader title={isEdit ? 'Sửa loại mặt hàng' : 'Thêm loại mặt hàng'} subtitle={isEdit ? category?.name : 'Danh mục dùng chung'} />
      <ScrollView contentContainerStyle={[styles.body, contentFrame.form]} keyboardShouldPersistTaps="handled">
        {banner ? <Banner message={banner} /> : null}
        <Field label={`${FIELD} *`} value={name} onChangeText={(t) => { setName(t); setError(undefined); }} error={error} hint="Tên không trùng với loại khác (BR22)" maxLength={100} />
      </ScrollView>
      <BottomCtaBar>
        <Button label="Lưu" loading={busy} onPress={save} />
        {isEdit && category ? (
          <>
            <Button
              label={category.active ? 'Ngừng sử dụng' : 'Dùng lại'}
              variant="secondary"
              disabled={busy}
              onPress={() => void run(() => updateAdminCategory(id!, { name: category.name, active: !category.active }))}
            />
            <TextButton label="Xóa loại mặt hàng" disabled={busy} onPress={() => setConfirmDelete(true)} />
          </>
        ) : null}
      </BottomCtaBar>
      <Dialog
        visible={confirmDelete}
        tone="danger"
        title="Xóa loại mặt hàng?"
        message={`Bạn có chắc chắn muốn xóa loại ${category?.name ?? ''}? Loại đang có thực phẩm không thể xóa.`}
        primaryLabel="Xóa"
        primaryLoading={busy}
        onPrimary={() => {
          setConfirmDelete(false);
          void run(() => deleteAdminCategory(id!), (e) => {
            if (catalogFailure(e) === 'inUse') {
              setInUse(true);
              return true;
            }
            return false;
          });
        }}
        secondaryLabel="Hủy"
        onSecondary={() => setConfirmDelete(false)}
      />
      <Dialog
        visible={inUse}
        title="Không thể xóa"
        message={MSG22}
        primaryLabel="Ngừng sử dụng"
        onPrimary={() => {
          setInUse(false);
          if (category) void run(() => updateAdminCategory(id!, { name: category.name, active: false }));
        }}
        secondaryLabel="Đóng"
        onSecondary={() => setInUse(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
});
