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
import { createAdminUnit, deleteAdminUnit, updateAdminUnit, type UnitDimension } from '@/features/admin/admin';
import { MSG22, catalogErrorMessage, catalogFailure } from '@/features/admin/catalog';
import { useAdminUnits } from '@/features/admin/queries';
import { DIMENSIONS, IMPACT_CONFIRM, baseUnitName, dimensionLabel, formatFactor, needsImpactConfirm, parseFactor, validateUnit, type UnitErrors } from '@/features/admin/units';
import { ChoiceSheet, SelectBox } from '@/features/fridge/pickers';
import { MSG10 } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';

/** UC23 · biến thể B (B3, B4): thêm hoặc sửa đơn vị đo; đơn vị cơ sở có hệ số 1 và không đổi (BR16); sửa hệ số cần xác nhận lần hai (B3a); đang dùng không xóa được (B3b, MSG22). */
export default function AdminUnitForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const units = useAdminUnits();
  const unit = units.data?.find((u) => u.id === id);
  const qc = useQueryClient();
  const show = useToastStore((s) => s.show);

  const [name, setName] = useState('');
  const [dimension, setDimension] = useState<UnitDimension>('mass');
  const [factor, setFactor] = useState('');
  const [loaded, setLoaded] = useState(!isEdit);
  const [errors, setErrors] = useState<UnitErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickDim, setPickDim] = useState(false);
  const [impact, setImpact] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [inUse, setInUse] = useState(false);

  useEffect(() => {
    if (!loaded && unit) {
      setName(unit.name);
      setDimension(unit.dimension);
      setFactor(formatFactor(unit.factor_to_base));
      setLoaded(true);
    }
  }, [loaded, unit]);

  const isBase = !!unit?.is_base;

  const finish = async () => {
    await qc.invalidateQueries({ queryKey: ['admin', 'units'] });
    await qc.invalidateQueries({ queryKey: ['catalog'] });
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
      const msg = catalogErrorMessage(e, 'Tên đơn vị', 'Hệ số quy đổi không hợp lệ: số dương, tối đa bốn chữ số thập phân.');
      if (catalogFailure(e) === 'duplicate') setErrors({ name: msg });
      else setBanner(msg);
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    const found = validateUnit(name, factor, isBase);
    setErrors(found);
    if (found.name || found.factor) return;
    const f = isBase ? '1' : parseFactor(factor)!;
    if (unit && !isBase && needsImpactConfirm(unit, { dimension, factor: f })) {
      setImpact(true);
      return;
    }
    void doSave(f);
  };

  const doSave = (f: string) =>
    run(() => (isEdit ? updateAdminUnit(id!, { name: name.trim(), dimension, factorToBase: f, active: unit?.active ?? true }) : createAdminUnit({ name: name.trim(), dimension, factorToBase: f })));

  if (isEdit && !unit) {
    return <View style={styles.root}><SubHeader title="Sửa đơn vị đo" /></View>;
  }

  const base = baseUnitName(units.data ?? [], dimension);

  return (
    <View style={styles.root}>
      <SubHeader title={isEdit ? 'Sửa đơn vị đo' : 'Thêm đơn vị đo'} subtitle={isEdit ? unit?.name : 'Danh mục dùng chung'} />
      <ScrollView contentContainerStyle={[styles.body, contentFrame.form]} keyboardShouldPersistTaps="handled">
        {banner ? <Banner message={banner} /> : null}
        <Field label="Tên đơn vị *" value={name} onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: undefined })); }} error={errors.name} hint="Ký hiệu duy nhất, ví dụ: lạng" maxLength={100} editable={!isBase} />
        <SelectBox label="Nhóm đại lượng *" value={dimensionLabel(dimension)} disabled={isBase} onPress={() => setPickDim(true)} />
        <Field
          label="Hệ số quy đổi *"
          value={isBase ? '1' : factor}
          onChangeText={(t) => { setFactor(t); setErrors((e) => ({ ...e, factor: undefined })); }}
          keyboardType="decimal-pad"
          error={errors.factor}
          editable={!isBase}
          hint={isBase ? 'Đơn vị cơ sở của nhóm luôn có hệ số 1 (BR16)' : `Số ${base} trong 1 đơn vị này (ví dụ lạng = 100 g)`}
        />
      </ScrollView>
      <BottomCtaBar>
        <Button label="Lưu" loading={busy} onPress={submit} />
        {isEdit && unit && !isBase ? (
          <>
            <Button
              label={unit.active ? 'Ngừng sử dụng' : 'Dùng lại'}
              variant="secondary"
              disabled={busy}
              onPress={() => void run(() => updateAdminUnit(id!, { name: unit.name, dimension: unit.dimension, factorToBase: String(unit.factor_to_base), active: !unit.active }))}
            />
            <TextButton label="Xóa đơn vị" disabled={busy} onPress={() => setConfirmDelete(true)} />
          </>
        ) : null}
      </BottomCtaBar>
      <ChoiceSheet
        visible={pickDim}
        title="Nhóm đại lượng"
        options={DIMENSIONS.map((d) => ({ id: d.key, label: d.label }))}
        selectedId={dimension}
        onSelect={(k) => { setDimension(k as UnitDimension); setPickDim(false); }}
        onClose={() => setPickDim(false)}
      />
      <Dialog
        visible={impact}
        tone="danger"
        title={IMPACT_CONFIRM.title}
        message={IMPACT_CONFIRM.message}
        primaryLabel="Tiếp tục"
        primaryLoading={busy}
        onPrimary={() => { setImpact(false); void doSave(parseFactor(factor)!); }}
        secondaryLabel="Hủy"
        onSecondary={() => setImpact(false)}
      />
      <Dialog
        visible={confirmDelete}
        tone="danger"
        title="Xóa đơn vị?"
        message={`Bạn có chắc chắn muốn xóa đơn vị ${unit?.name ?? ''}? Đơn vị đang được dùng không thể xóa.`}
        primaryLabel="Xóa"
        onPrimary={() => {
          setConfirmDelete(false);
          void run(() => deleteAdminUnit(id!), (e) => {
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
          if (unit) void run(() => updateAdminUnit(id!, { name: unit.name, dimension: unit.dimension, factorToBase: String(unit.factor_to_base), active: false }));
        }}
        secondaryLabel="Đóng"
        onSecondary={() => setInUse(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
});
