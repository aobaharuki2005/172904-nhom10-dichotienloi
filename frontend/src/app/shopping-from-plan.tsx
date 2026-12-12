import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { SubHeader } from '@/components/SubHeader';
import { TextButton } from '@/components/TextButton';
import { unitName, useCatalog } from '@/features/catalog/queries';
import { useActiveSpace } from '@/features/home/queries';
import { confirmShoppingFromPlan, isStocked, previewShoppingFromPlan } from '@/features/plan/plan';
import { isListCompleted, lineErrors, listChoiceLabel, listsInRange, planListName, proposalLines, selectedLines, SHORTAGE_MSG, skippedNote, type ProposalLine } from '@/features/plan/shortage';
import { formatDate, parseDate, todayVn } from '@/features/shared/format';
import { failureKind, failureMessage, MSG33 } from '@/features/shared/messages';
import { useShoppingLists } from '@/features/shopping/queries';
import { validateListInput } from '@/features/shopping/shopping';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC10 · A2 Nguyên liệu cần mua từ lịch: xem trước phần thiếu (S15), sửa/bỏ chọn dòng, tạo danh sách mới (A3) hoặc gộp vào danh sách có sẵn (E02); E01b khi tủ đã đủ (MSG15). */
export default function ShoppingFromPlanScreen() {
  const { from, to } = useLocalSearchParams<{ from: string; to: string }>();
  const { spaceId, space } = useActiveSpace();
  const catalog = useCatalog().data;
  const queryClient = useQueryClient();
  const lists = useShoppingLists();
  const today = todayVn();

  const [lines, setLines] = useState<ProposalLine[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [dateText, setDateText] = useState(formatDate(today));
  const [state, setState] = useState<'loading' | 'ready' | 'stocked' | 'error'>('loading');
  const [loadError, setLoadError] = useState(MSG33);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dateError, setDateError] = useState<string | undefined>();
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [merging, setMerging] = useState(false);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  async function load() {
    if (!spaceId || !from || !to) return;
    setState('loading');
    try {
      const r = await previewShoppingFromPlan(spaceId, from, to);
      if (isStocked(r)) {
        setState('stocked');
        return;
      }
      const proposal = proposalLines(r.lines ?? []);
      setLines(proposal);
      setNote(skippedNote(r.skippedMeals));
      const suggested = r.suggestedPlannedDate && r.suggestedPlannedDate >= today ? r.suggestedPlannedDate : today;
      setDateText(formatDate(suggested));
      setState('ready');
    } catch (e) {
      setLoadError(failureMessage(e));
      setState('error');
    }
  }

  useEffect(() => {
    void load();
  }, [spaceId, from, to]);

  const inRange = useMemo(() => listsInRange(lists.data ?? [], from ?? '', to ?? ''), [lists.data, from, to]);
  const chosen = lines.filter((l) => l.checked);

  function patch(i: number, p: Partial<ProposalLine>) {
    setLines((prev) => prev.map((l, j) => (j === i ? { ...l, ...p } : l)));
    setErrors({});
    setBanner(null);
  }

  function valid(): boolean {
    const e = lineErrors(lines);
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function run(target: Parameters<typeof confirmShoppingFromPlan>[4]) {
    if (!spaceId || !from || !to || busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const r = await confirmShoppingFromPlan(spaceId, from, to, selectedLines(lines), target);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['shopping-lists'] }), queryClient.invalidateQueries({ queryKey: ['shopping-list'] })]);
      useToastStore.getState().show(SHORTAGE_MSG.saved);
      setMerging(false);
      if (r.listId) router.replace({ pathname: '/shopping-list', params: { id: r.listId } });
      else router.back();
    } catch (e) {
      if (failureKind(e) === 'conflict' || isListCompleted(e)) {
        setMerging(false);
        setConflict(true);
        void lists.refetch();
      } else {
        setMerging(false);
        setBanner(failureMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }

  function createNew() {
    if (!valid()) return;
    const date = parseDate(dateText);
    const err = validateListInput('x', date, today);
    if (err.date) {
      setDateError(err.date);
      return;
    }
    setDateError(undefined);
    void run({ plannedDate: date!, name: planListName(from!, to!) });
  }

  function openMerge() {
    if (!valid()) return;
    setTargetId(inRange[0]?.id ?? null);
    setMerging(true);
  }

  const title = 'Nguyên liệu cần mua';
  const subtitle = `${from ? formatDate(from).slice(0, 5) : ''} – ${to ? formatDate(to).slice(0, 5) : ''} · ${space?.name ?? ''}`;

  return (
    <View style={styles.screen}>
      <SubHeader title={title} />
      {state === 'loading' ? (
        <ActivityIndicator style={styles.loading} color={colors.green.primary} />
      ) : state === 'error' ? (
        <View style={styles.pad}>
          <Banner message={loadError} />
          <TextButton label="Thử lại" onPress={() => void load()} />
        </View>
      ) : state === 'stocked' ? (
        <View style={styles.empty}>
          <Icon name="check" size={48} color={colors.green.primary} />
          <Text style={styles.emptyTitle}>Không cần mua thêm</Text>
          <Text style={styles.emptyText}>{SHORTAGE_MSG.enough}</Text>
          <Button label="Về Kế hoạch" onPress={() => router.back()} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
            <Text style={styles.subtitle}>{subtitle}</Text>
            {note ? (
              <View style={styles.note}>
                <Icon name="info" size={20} color={colors.gray.g04} />
                <Text style={styles.noteText}>{note}</Text>
              </View>
            ) : null}
            {banner ? <Banner message={banner} /> : null}
            <Field label="Ngày dự kiến mua (đề xuất)" value={dateText} onChangeText={(t) => { setDateText(t); setDateError(undefined); }} keyboardType="numbers-and-punctuation" error={dateError} trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />} />
            <View>
              {lines.map((l, i) => (
                <View key={`${l.foodId}-${l.unitId}`} style={styles.row}>
                  <Pressable accessibilityRole="checkbox" accessibilityLabel={l.name} accessibilityState={{ checked: l.checked }} hitSlop={6} onPress={() => patch(i, { checked: !l.checked })}>
                    <View style={[styles.box, l.checked && styles.boxOn]}>{l.checked ? <Icon name="check" size={16} color={colors.white} /> : null}</View>
                  </Pressable>
                  <View style={styles.texts}>
                    <Text style={styles.name}>{l.name}</Text>
                    <Text style={styles.sub}>{l.usedFor}</Text>
                    {errors[String(i)] ? <Text style={styles.err}>{errors[String(i)]}</Text> : null}
                  </View>
                  <View style={styles.qtyWrap}>
                    <View style={[styles.qtyBox, errors[String(i)] ? styles.qtyErr : null]}>
                      <TextInput accessibilityLabel={`Số lượng ${l.name}`} value={l.quantity} onChangeText={(t) => patch(i, { quantity: t })} keyboardType="decimal-pad" editable={l.checked} style={styles.qtyInput} />
                    </View>
                    <Text style={styles.unit}>{unitName(catalog, l.unitId)}</Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
          <BottomCtaBar>
            <Button label="Tạo danh sách" loading={busy} disabled={chosen.length === 0} onPress={createNew} />
            <Button label="Gộp vào danh sách có sẵn" variant="secondary" disabled={chosen.length === 0 || busy} onPress={openMerge} />
          </BottomCtaBar>

          <BottomSheet visible={merging} title="Gộp vào danh sách" subtitle={`Danh sách chưa hoàn tất trong ${from ? formatDate(from).slice(0, 5) : ''} – ${to ? formatDate(to).slice(0, 5) : ''}`} onClose={() => setMerging(false)}>
            <View style={styles.sheet}>
              {inRange.length === 0 ? <Text style={styles.noLists}>{SHORTAGE_MSG.noOpenLists}</Text> : null}
              {inRange.map((l) => (
                <Pressable key={l.id} accessibilityRole="radio" accessibilityLabel={l.name} accessibilityState={{ selected: l.id === targetId }} style={styles.choice} onPress={() => setTargetId(l.id)}>
                  <View style={[styles.radio, l.id === targetId && styles.radioOn]}>{l.id === targetId ? <View style={styles.dot} /> : null}</View>
                  <View style={styles.texts}>
                    <Text style={styles.name}>{l.name}</Text>
                    <Text style={styles.sub}>{`${l.plannedDate === today ? 'Hôm nay' : formatDate(l.plannedDate)} · ${l.status === 'shopping' ? 'Đang mua' : 'Đang lập'}`}</Text>
                  </View>
                </Pressable>
              ))}
              <Text style={styles.sub}>{SHORTAGE_MSG.mergeNote}</Text>
              <Button label="Gộp" loading={busy} disabled={!targetId} onPress={() => targetId && void run({ listId: targetId })} />
            </View>
          </BottomSheet>
          <Dialog visible={conflict} title={SHORTAGE_MSG.conflictTitle} message="Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục." primaryLabel={SHORTAGE_MSG.reselect} onPrimary={() => { setConflict(false); openMerge(); }} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  loading: { marginTop: 32 },
  pad: { padding: 16, gap: 12 },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  note: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: 12, backgroundColor: colors.gray.g01 },
  noteText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.black },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: colors.gray.g03, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green.primary, borderColor: colors.green.primary },
  texts: { flex: 1, gap: 2 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  err: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.red.dark },
  qtyWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBox: { width: 76, height: 40, borderWidth: 1, borderColor: colors.gray.g03, borderRadius: 8, backgroundColor: colors.white, justifyContent: 'center', paddingHorizontal: 10 },
  qtyErr: { borderColor: colors.red.primary },
  qtyInput: { textAlign: 'right', fontFamily: font.medium, fontSize: 16, color: colors.black, padding: 0 },
  unit: { minWidth: 24, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  emptyText: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center', marginBottom: 12 },
  sheet: { paddingHorizontal: 16, gap: 12 },
  noLists: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.gray.g03, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.green.primary },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.green.primary },
});
