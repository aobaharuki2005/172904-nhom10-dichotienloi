import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { isApiError } from '@/api';
import { unitName, useCatalog } from '@/features/catalog/queries';
import { useActiveSpace } from '@/features/home/queries';
import { useShoppingList } from '@/features/shopping/queries';
import { copyListWithEdits, SHOPPING_MSG, validateListInput, type CopyEdit } from '@/features/shopping/shopping';
import { formatDate, formatQuantity, parseDate, parseQuantity, todayVn } from '@/features/shared/format';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const OFFLINE_MSG = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

/** UC08 · A1 Tạo danh sách từ danh sách cũ: chọn mặt hàng, chỉnh số lượng rồi tạo bản sao. */
export default function ShoppingCopy() {
  const { top } = useSafeAreaInsets();
  const { sourceId } = useLocalSearchParams<{ sourceId: string }>();
  const queryClient = useQueryClient();
  const { spaceId } = useActiveSpace();
  const catalog = useCatalog();
  const source = useShoppingList(sourceId);
  const list = source.data?.list;
  const items = source.data?.items ?? [];

  const [name, setName] = useState('');
  const [dateText, setDateText] = useState(formatDate(todayVn()));
  const [edits, setEdits] = useState<Record<string, CopyEdit>>({});
  const [errors, setErrors] = useState<{ name?: string; date?: string }>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [offline, setOffline] = useState(false);
  const [failed, setFailed] = useState(false);
  const prefilled = useRef(false);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const rowY = useRef<Record<string, number>>({});
  const focusedRow = useRef<string | null>(null);
  const [kbHeight, setKbHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      setKbHeight(e.endCoordinates.height);
      if (focusedRow.current) revealRow(focusedRow.current, 500);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  // Bàn phím số che ô đang nhập: chừa chỗ ở cuối và cuộn dòng lên phía trên bàn phím.
  function revealRow(id: string, delay = 300) {
    setTimeout(() => scroller.current?.scrollTo({ y: Math.max(0, (rowY.current[id] ?? 0) - 120), animated: true }), delay);
  }

  useEffect(() => {
    if (!list || prefilled.current) return;
    prefilled.current = true;
    setName(list.name);
    setEdits(
      Object.fromEntries(items.map((i) => [i.id, { keep: true, quantity: formatQuantity(i.quantity) }])),
    );
  }, [list, items]);

  const selected = items.filter((i) => edits[i.id]?.keep);
  const allOn = items.length > 0 && selected.length === items.length;

  function toggle(id: string, keep: boolean) {
    setEdits((e) => ({ ...e, [id]: { ...e[id], keep } }));
  }

  function setQuantity(id: string, quantity: string) {
    setEdits((e) => ({ ...e, [id]: { ...e[id], quantity } }));
    setRowErrors((r) => {
      const { [id]: _cleared, ...rest } = r;
      return rest;
    });
  }

  function toggleAll() {
    setEdits((e) => Object.fromEntries(items.map((i) => [i.id, { ...e[i.id], keep: !allOn }])));
  }

  function failure(err: unknown) {
    if (isApiError(err) && err.isOffline) setOffline(true);
    else setFailed(true);
  }

  async function create() {
    if (saving || !spaceId || !sourceId || !list) return;
    const plannedDate = parseDate(dateText);
    const found = validateListInput(name, plannedDate, todayVn());
    setErrors(found);
    const rows: Record<string, string> = {};
    for (const item of selected) {
      if (!parseQuantity(edits[item.id].quantity)) rows[item.id] = SHOPPING_MSG.quantity;
    }
    setRowErrors(rows);
    if (Object.keys(found).length > 0 || Object.keys(rows).length > 0 || !plannedDate) return;

    setSaving(true);
    setOffline(false);
    setFailed(false);
    try {
      const created = await copyListWithEdits(spaceId, sourceId, { name: name.trim(), plannedDate }, items, edits);
      await queryClient.invalidateQueries({ queryKey: ['shopping-lists', spaceId] });
      useToastStore.getState().show(SHOPPING_MSG.saved);
      router.replace({ pathname: '/shopping-list', params: { id: created.id } });
    } catch (err) {
      failure(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.back} onPress={() => router.back()}>
          <Icon name="chevronLeft" />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title}>Tạo từ danh sách cũ</Text>
          {list ? <Text style={styles.subtitle}>{`Nguồn: ${list.name} · ${formatDate(list.plannedDate)}`}</Text> : null}
        </View>
      </View>

      <ScrollView ref={scroller} contentContainerStyle={[styles.content, kbHeight ? { paddingBottom: kbHeight + 24 } : null]} keyboardShouldPersistTaps="handled">
        {offline ? (
          <View style={styles.offline}>
            <Banner message={OFFLINE_MSG} />
            <TextButton label="Thử lại" onPress={() => void create()} />
          </View>
        ) : null}
        {failed ? <Banner message="Không thể tạo danh sách. Vui lòng thử lại." /> : null}

        {list ? (
          <>
            <Field label="Tên danh sách" value={name} onChangeText={(v) => { setName(v); setErrors((e) => ({ ...e, name: undefined })); }} error={errors.name} />
            <Field
              label="Dự kiến mua *"
              value={dateText}
              onChangeText={(v) => { setDateText(v); setErrors((e) => ({ ...e, date: undefined })); }}
              keyboardType="numbers-and-punctuation"
              placeholder="dd/MM/yyyy"
              error={errors.date}
            />

            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>{`Mặt hàng (${selected.length}/${items.length} đã chọn)`}</Text>
              <TextButton label={allOn ? 'Bỏ chọn tất cả' : 'Chọn tất cả'} onPress={toggleAll} />
            </View>

            {items.map((item) => {
              const edit = edits[item.id];
              const on = !!edit?.keep;
              return (
                <View key={item.id} style={styles.rowWrap} onLayout={(e) => { rowY.current[item.id] = e.nativeEvent.layout.y; }}>
                  <View style={styles.row}>
                    <View style={styles.check}>
                      <Checkbox label={item.name} checked={on} onChange={(v) => toggle(item.id, v)} />
                    </View>
                    <View style={[styles.qty, !on && styles.qtyOff]}>
                      <TextInput
                        underlineColorAndroid="transparent"
                        accessibilityLabel={`Số lượng ${item.name}`}
                        editable={on}
                        keyboardType="decimal-pad"
                        value={edit?.quantity ?? ''}
                        onChangeText={(v) => setQuantity(item.id, v)}
                        onFocus={() => { focusedRow.current = item.id; revealRow(item.id, 500); }}
                        onBlur={() => { focusedRow.current = null; }}
                        style={styles.qtyInput}
                      />
                    </View>
                    <Text style={styles.unit}>{unitName(catalog.data, item.unitId)}</Text>
                  </View>
                  {rowErrors[item.id] ? <Text style={styles.rowError}>{rowErrors[item.id]}</Text> : null}
                </View>
              );
            })}
          </>
        ) : null}
      </ScrollView>

      {list ? (
        <BottomCtaBar>
          <Button label={`Tạo (${selected.length} mặt hàng)`} disabled={selected.length === 0} loading={saving} onPress={() => void create()} />
        </BottomCtaBar>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  content: { gap: 12, padding: 16 },
  offline: { gap: 4 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  sectionTitle: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  rowWrap: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  check: { flex: 1 },
  qty: { width: 64, height: 40, borderWidth: 1, borderColor: colors.gray.g03, borderRadius: 8, justifyContent: 'center', paddingHorizontal: 4 },
  qtyInput: { padding: 0, textAlign: 'center', fontFamily: font.medium, fontSize: 15, color: colors.black },
  qtyOff: { opacity: 0.4 },
  unit: { width: 40, fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  rowError: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.red.dark },
});
