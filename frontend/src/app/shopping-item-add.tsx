import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardAwareScrollView } from '@/components/KeyboardAwareScrollView';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { isApiError } from '@/api';
import { unitName, unitsOfSameDimension, useCatalog, useFoodSuggest, type CatalogUnit } from '@/features/catalog/queries';
import { useActiveSpace } from '@/features/home/queries';
import { formatQuantity, parseQuantity } from '@/features/shared/format';
import { addItem, deleteItem, mergedMessage, patchItem, SHOPPING_MSG, validateItemDraft, wasMerged } from '@/features/shopping/shopping';
import { useShoppingList } from '@/features/shopping/queries';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const OFFLINE_MSG = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

type Errors = { name?: string; quantity?: string; unit?: string; notes?: string };
type Food = { id: string; unitId: string };

/** UC08 · 04 Thêm mặt hàng (E02 lỗi số lượng, E09 mất kết nối) và sửa/xóa mặt hàng chưa cất tủ. */
export default function ShoppingItemAdd() {
  const { top } = useSafeAreaInsets();
  const { listId, itemId, name: nameParam } = useLocalSearchParams<{ listId: string; itemId?: string; name?: string }>();
  const isEdit = !!itemId;
  const queryClient = useQueryClient();
  const { spaceId } = useActiveSpace();
  const catalog = useCatalog();
  const list = useShoppingList(listId);
  const item = list.data?.items.find((i) => i.id === itemId);

  const [name, setName] = useState(nameParam ?? '');
  const [suggestOn, setSuggestOn] = useState(false);
  const [food, setFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState('');
  const [unitId, setUnitId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [unitOpen, setUnitOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [offline, setOffline] = useState(false);
  const [failed, setFailed] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const prefilled = useRef(false);

  const suggestQuery = isEdit || !suggestOn ? '' : name;
  const suggest = useFoodSuggest(spaceId, suggestQuery);
  const showSuggest = !isEdit && suggestOn && name.trim().length >= 2;

  useEffect(() => {
    if (!isEdit || !item) return;
    if (item.status === 'stocked') {
      useToastStore.getState().show(SHOPPING_MSG.stocked);
      router.back();
      return;
    }
    if (prefilled.current) return;
    prefilled.current = true;
    setName(item.name);
    setQuantity(formatQuantity(item.quantity));
    setUnitId(item.unitId);
    setNotes(item.notes);
  }, [isEdit, item]);

  const unitOptions: CatalogUnit[] = food
    ? unitsOfSameDimension(catalog.data, food.unitId)
    : catalog.data?.units ?? [];
  const selectedUnit = unitName(catalog.data, unitId ?? '');

  function onNameChange(v: string) {
    setName(v);
    setSuggestOn(true);
    setFood(null);
    setErrors((e) => ({ ...e, name: undefined }));
  }

  function pickSuggestion(s: { id: string; name: string; unitId: string }) {
    setName(s.name);
    setFood({ id: s.id, unitId: s.unitId });
    setUnitId(s.unitId);
    setSuggestOn(false);
    setErrors((e) => ({ ...e, name: undefined, unit: undefined }));
  }

  function pickFreeName() {
    setFood(null);
    setSuggestOn(false);
  }

  function failure(err: unknown) {
    if (isApiError(err) && err.isConflict) setConflict(true);
    else if (isApiError(err) && err.isOffline) setOffline(true);
    else setFailed(true);
  }

  async function refreshList() {
    await queryClient.invalidateQueries({ queryKey: ['shopping-list', spaceId, listId] });
    await queryClient.invalidateQueries({ queryKey: ['shopping-lists', spaceId] });
  }

  async function save() {
    if (saving || !spaceId || !listId) return;
    const found = validateItemDraft({ name, quantity, unitId, notes });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (isEdit && !item) return;
    const qty = parseQuantity(quantity);
    if (!qty || !unitId) return;

    const before = list.data?.items ?? [];
    setSaving(true);
    setOffline(false);
    setFailed(false);
    try {
      const trimmedName = name.trim();
      const trimmedNotes = notes.trim();
      if (isEdit && item) {
        await patchItem(spaceId, item.id, item.version, { ...(item.foodId ? {} : { name: trimmedName }), quantity: qty, notes: trimmedNotes });
        useToastStore.getState().show(SHOPPING_MSG.saved);
      } else {
        const returned = await addItem(spaceId, listId, {
          ...(food ? { foodId: food.id } : { name: trimmedName }),
          unitId,
          quantity: qty,
          ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        });
        useToastStore.getState().show(
          wasMerged(before, returned) ? mergedMessage(returned, unitName(catalog.data, returned.unitId)) : SHOPPING_MSG.saved,
        );
      }
      await refreshList();
      router.back();
    } catch (err) {
      failure(err);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!spaceId || !item) return;
    setConfirmDelete(false);
    try {
      await deleteItem(spaceId, item.id);
      await refreshList();
      useToastStore.getState().show(SHOPPING_MSG.saved);
      router.back();
    } catch (err) {
      failure(err);
    }
  }

  const ready = !isEdit || (!!item && item.status !== 'stocked');

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={() => router.back()}>
          <Icon name="clear" size={24} color={colors.black} />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title}>{isEdit ? 'Sửa mặt hàng' : 'Thêm mặt hàng'}</Text>
          <Text style={styles.subtitle}>{list.data?.list.name ?? ''}</Text>
        </View>
      </View>

      <KeyboardAwareScrollView contentContainerStyle={[styles.content, contentFrame.form]} keyboardShouldPersistTaps="handled">
        {offline ? (
          <View style={styles.offline}>
            <Banner message={OFFLINE_MSG} />
            <TextButton label="Thử lại" onPress={() => void save()} />
          </View>
        ) : null}
        {failed ? <Banner message="Không thể lưu mặt hàng. Vui lòng thử lại." /> : null}

        {ready ? (
          <>
            <View style={styles.nameBlock}>
              <Field
                label="Thực phẩm *"
                value={name}
                onChangeText={onNameChange}
                error={errors.name}
                placeholder="Ví dụ: Cà chua"
              />
              {showSuggest ? (
                <View style={styles.suggestCard}>
                  {(suggest.data ?? []).map((s) => (
                    <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={s.name} style={styles.suggestRow} onPress={() => pickSuggestion(s)}>
                      <Text style={styles.suggestName}>{s.name}</Text>
                      <Text style={styles.suggestUnit}>{unitName(catalog.data, s.unitId)}</Text>
                    </Pressable>
                  ))}
                  <Pressable accessibilityRole="button" accessibilityLabel={`Dùng tên tự do: ${name.trim()}`} style={styles.suggestRow} onPress={pickFreeName}>
                    <Text style={styles.freeName}>Dùng tên tự do: {name.trim()}</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            <View style={styles.row}>
              <View style={styles.grow}>
                <Field
                  label="Số lượng *"
                  value={quantity}
                  onChangeText={(v) => {
                    setQuantity(v);
                    setErrors((e) => ({ ...e, quantity: undefined }));
                  }}
                  keyboardType="decimal-pad"
                  placeholder="0,5"
                  error={errors.quantity}
                />
              </View>
              <View style={styles.unitBlock}>
                <Text style={styles.unitLabel}>Đơn vị *</Text>
                {isEdit ? (
                  <View style={[styles.unitBox, styles.unitBoxReadOnly]}>
                    <Text style={styles.unitText}>{selectedUnit}</Text>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Đơn vị *"
                    style={styles.unitBox}
                    onPress={() => setUnitOpen(true)}
                  >
                    <Text style={styles.unitText}>{selectedUnit || 'Chọn'}</Text>
                    <Icon name="chevronDown" size={20} color={colors.gray.g04} />
                  </Pressable>
                )}
                {errors.unit ? <Text style={styles.unitError}>{errors.unit}</Text> : null}
              </View>
            </View>

            <Field
              label="Ghi chú"
              value={notes}
              onChangeText={(v) => {
                setNotes(v);
                setErrors((e) => ({ ...e, notes: undefined }));
              }}
              multiline
              error={errors.notes}
            />
            <Text style={styles.counter}>{notes.length}/200</Text>
          </>
        ) : null}
      </KeyboardAwareScrollView>

      {ready ? (
        <BottomCtaBar>
          {isEdit ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Xóa mặt hàng" style={styles.deleteBtn} onPress={() => setConfirmDelete(true)}>
              <Text style={styles.deleteText}>Xóa mặt hàng</Text>
            </Pressable>
          ) : null}
          <Button label="Lưu" loading={saving} onPress={() => void save()} />
        </BottomCtaBar>
      ) : null}

      <BottomSheet visible={unitOpen} title="Chọn đơn vị" onClose={() => setUnitOpen(false)}>
        <View style={styles.sheetList}>
          {unitOptions.map((u) => (
            <Pressable
              key={u.id}
              accessibilityRole="button"
              accessibilityLabel={u.name}
              style={[styles.unitOption, u.id === unitId && styles.unitOptionOn]}
              onPress={() => {
                setUnitId(u.id);
                setErrors((e) => ({ ...e, unit: undefined }));
                setUnitOpen(false);
              }}
            >
              <Text style={styles.unitOptionText}>{u.name}</Text>
            </Pressable>
          ))}
        </View>
      </BottomSheet>

      <Dialog
        visible={conflict}
        title="Dữ liệu đã thay đổi"
        message="Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục."
        primaryLabel="Tải lại"
        onPrimary={() => {
          setConflict(false);
          prefilled.current = false;
          void refreshList();
        }}
      />
      <Dialog
        visible={confirmDelete}
        title="Xóa mặt hàng?"
        message={`Bạn có chắc chắn muốn xóa “${item?.name ?? ''}” khỏi danh sách?`}
        primaryLabel="Xóa"
        tone="danger"
        onPrimary={() => void remove()}
        secondaryLabel="Hủy"
        onSecondary={() => setConfirmDelete(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  content: { gap: 12, padding: 16 },
  offline: { gap: 4 },
  nameBlock: { gap: 8 },
  suggestCard: { borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 12, backgroundColor: colors.white, overflow: 'hidden' },
  suggestRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 12, paddingVertical: 12 },
  suggestName: { flex: 1, fontFamily: font.medium, fontSize: 15, lineHeight: 20, color: colors.black },
  suggestUnit: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  freeName: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  grow: { flex: 1 },
  unitBlock: { width: 110, gap: 6 },
  unitLabel: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  unitBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 50, paddingLeft: 12, paddingRight: 8, borderRadius: 8, backgroundColor: colors.gray.g01 },
  unitBoxReadOnly: { opacity: 0.6 },
  unitText: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  unitError: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.red.dark },
  counter: { alignSelf: 'flex-end', fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  deleteBtn: { alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 16 },
  deleteText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.red.dark },
  sheetList: { paddingHorizontal: 16, paddingBottom: 8, gap: 4 },
  unitOption: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 8 },
  unitOptionOn: { backgroundColor: colors.green.light },
  unitOptionText: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
});
