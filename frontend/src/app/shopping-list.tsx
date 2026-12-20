import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, useNavigation, usePreventRemove, type NavigationAction } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isApiError, useSessionStore } from '@/api';
import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Icon } from '@/components/Icon';
import { StatusChip } from '@/components/StatusChip';
import { TextButton } from '@/components/TextButton';
import { unitName, useCatalog } from '@/features/catalog/queries';
import { listStatusChip } from '@/features/fridge/status';
import { formatDate } from '@/features/shared/format';
import { useActiveSpace, useProfile } from '@/features/home/queries';
import { useSpaceDetail } from '@/features/groups/queries';
import { AssignSheet } from '@/features/shopping/AssignSheet';
import { EditListSheet, type EditMode } from '@/features/shopping/EditListSheet';
import { ItemRow } from '@/features/shopping/ItemRow';
import { PurchaseSheet, type PurchaseInput } from '@/features/shopping/PurchaseSheet';
import { useShoppingList } from '@/features/shopping/queries';
import { addItem, assignItems, assignResultMessage, classifyPurchase, deleteList, mergedMessage, needsOnBehalf, parseQuickAdd, progress, PURCHASE_MSG, purchaseItem, savePurchaseDetails, SHOPPING_MSG, undoPurchase, updateList, wasMerged, type ShoppingItem } from '@/features/shopping/shopping';
import { useToastStore } from '@/state/toast';
import { contentFrame, useContentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const OFFLINE = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
const GENERIC = 'Không thể thực hiện thao tác. Vui lòng thử lại.';
const CONFLICT = 'Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục.';
const RELOAD = 'Tải lại';

/** Chi tiết danh sách mua sắm (UC08 · 03, 04b): thêm nhanh, danh sách mặt hàng, menu ⋮ đổi tên, đổi ngày, xóa. */
export default function ShoppingListScreen() {
  const { expanded } = useContentLayout();
  const { id } = useLocalSearchParams<{ id: string }>();
  const listId = id;
  const { top } = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const { spaceId, space } = useActiveSpace();
  const userId = useSessionStore((s) => s.session?.userId);
  const profile = useProfile().data;
  const catalog = useCatalog().data;
  const query = useShoppingList(listId);
  const list = query.data?.list;
  const items = query.data?.items ?? [];
  const members = useSpaceDetail(space?.kind === 'family' ? (spaceId ?? undefined) : undefined).data?.members ?? [];

  const navigation = useNavigation();
  const [leaveAction, setLeaveAction] = useState<NavigationAction | null>(null);
  const [leaveNow, setLeaveNow] = useState(false);
  const needsStock = list?.status === 'completed' && items.some((i) => i.status === 'purchased');
  usePreventRemove(needsStock && !leaveNow, ({ data }) => setLeaveAction(data.action));
  useEffect(() => {
    if (leaveNow && leaveAction) navigation.dispatch(leaveAction);
  }, [leaveNow, leaveAction, navigation]);

  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [noPermission, setNoPermission] = useState(false);
  const [quick, setQuick] = useState('');
  const [banner, setBanner] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [edit, setEdit] = useState<EditMode | null>(null);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [conflictLabel, setConflictLabel] = useState(RELOAD);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [purchase, setPurchase] = useState<ShoppingItem | null>(null);
  const [onBehalfItem, setOnBehalfItem] = useState<ShoppingItem | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const completed = list?.status === 'completed';
  const purchasedCount = items.filter((i) => i.status === 'purchased').length;
  const spaceLabel = space?.kind === 'personal' ? 'Cá nhân' : (space?.name ?? '');
  const canAssign = space?.kind === 'family' && space?.role === 'leader' && !!list && list.status !== 'completed';
  const memberName = (id: string | null) => members.find((m) => m.userId === id)?.fullName;
  const buyerOf = (id: string | null) => (id ? (memberName(id) ?? (id === userId ? profile?.fullName : undefined)) : undefined);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shopping-list', spaceId, listId] }),
      queryClient.invalidateQueries({ queryKey: ['shopping-lists', spaceId] }),
    ]);
  }

  function failed(e: unknown): string {
    if (isApiError(e) && e.isOffline) return OFFLINE;
    return GENERIC;
  }

  function exitSelect() {
    setSelecting(false);
    setSelectedIds([]);
  }

  function startSelect(item: ShoppingItem) {
    setSelecting(true);
    setSelectedIds([item.id]);
  }

  function toggleSelect(item: ShoppingItem) {
    setSelectedIds((ids) => (ids.includes(item.id) ? ids.filter((x) => x !== item.id) : [...ids, item.id]));
  }

  async function submitAssign(userId: string | null) {
    if (!spaceId || !list || assignBusy) return;
    const selected = items.filter((i) => selectedIds.includes(i.id));
    setAssignBusy(true);
    setAssignError(null);
    try {
      const r = await assignItems(spaceId, selected, userId);
      setAssignOpen(false);
      exitSelect();
      showToast(assignResultMessage(r.done, userId === null ? 0 : r.skipped));
      await refresh();
    } catch (e) {
      if (isApiError(e) && e.status === 403) {
        setAssignOpen(false);
        exitSelect();
        setNoPermission(true);
        void queryClient.invalidateQueries({ queryKey: ['spaces'] });
        await refresh();
      } else if (isApiError(e) && e.isConflict) {
        setAssignOpen(false);
        exitSelect();
        setConflict(true);
      } else {
        setAssignError(failed(e));
        void refresh();
      }
    } finally {
      setAssignBusy(false);
    }
  }

  async function quickAdd() {
    const text = quick.trim();
    if (!text || !spaceId || !list || adding) return;
    const parsed = parseQuickAdd(text, catalog?.units ?? []);
    if (!parsed) {
      router.push({ pathname: '/shopping-item-add', params: { listId, name: text } });
      return;
    }
    const before = items;
    setAdding(true);
    setBanner(null);
    try {
      const item = await addItem(spaceId, listId, parsed);
      if (wasMerged(before, item)) showToast(mergedMessage(item, unitName(catalog, item.unitId)));
      else showToast(SHOPPING_MSG.saved);
      setQuick('');
      await refresh();
    } catch (e) {
      if (isApiError(e) && e.isConflict) setConflict(true);
      else setBanner(failed(e));
    } finally {
      setAdding(false);
    }
  }

  function openPurchaseConflict() {
    setConflictLabel(PURCHASE_MSG.conflictAction);
    setConflict(true);
  }

  function toggle(item: ShoppingItem) {
    if (!spaceId || busyItemId === item.id) return;
    if (item.status === 'stocked') {
      showToast(SHOPPING_MSG.stocked);
      return;
    }
    if (item.status === 'skipped') return;
    if (item.status === 'purchased') {
      void undo(item);
      return;
    }
    if (needsOnBehalf(item, userId)) {
      setOnBehalfItem(item);
      return;
    }
    void doPurchase(item, false);
  }

  function failedAction(e: unknown, retry: () => void) {
    if (isApiError(e) && e.isOffline) showToast(OFFLINE, { label: 'Thử lại', onPress: retry });
    else if (isApiError(e) && e.isConflict) {
      void refresh();
      openPurchaseConflict();
    } else showToast(GENERIC);
  }

  async function undo(item: ShoppingItem) {
    if (!spaceId) return;
    setBusyItemId(item.id);
    try {
      await undoPurchase(spaceId, item.id);
      showToast(SHOPPING_MSG.saved);
      await refresh();
    } catch (e) {
      failedAction(e, () => void undo(item));
    } finally {
      setBusyItemId(null);
    }
  }

  async function doPurchase(item: ShoppingItem, onBehalf: boolean) {
    if (!spaceId) return;
    setBusyItemId(item.id);
    try {
      const r = await purchaseItem(spaceId, item.id, onBehalf ? { onBehalf: true } : {});
      await refresh();
      if (classifyPurchase(r, userId) === 'taken') {
        openPurchaseConflict();
      } else {
        setSaveError(null);
        setPurchase(r.current);
      }
    } catch (e) {
      failedAction(e, () => void doPurchase(item, onBehalf));
    } finally {
      setBusyItemId(null);
    }
  }

  async function saveDetails(input: PurchaseInput) {
    if (!spaceId || !purchase || saveBusy) return;
    setSaveBusy(true);
    setSaveError(null);
    try {
      await savePurchaseDetails(spaceId, purchase, input);
      setPurchase(null);
      showToast(SHOPPING_MSG.saved);
      await refresh();
    } catch (e) {
      if (isApiError(e) && e.isConflict) {
        setPurchase(null);
        openPurchaseConflict();
      } else setSaveError(failed(e));
    } finally {
      setSaveBusy(false);
    }
  }

  function openItem(item: ShoppingItem) {
    if (item.status === 'stocked') {
      showToast(SHOPPING_MSG.stocked);
      return;
    }
    if (completed) return;
    router.push({ pathname: '/shopping-item-add', params: { listId, itemId: item.id } });
  }

  async function submitEdit(patch: { name?: string; plannedDate?: string }) {
    if (!spaceId || !list || busy) return;
    setBusy(true);
    setSheetError(null);
    try {
      await updateList(spaceId, listId, list.version, patch);
      setEdit(null);
      showToast(SHOPPING_MSG.saved);
      await refresh();
    } catch (e) {
      if (isApiError(e) && e.isConflict) {
        setEdit(null);
        setConflict(true);
      } else setSheetError(failed(e));
    } finally {
      setBusy(false);
    }
  }

  async function removeList() {
    if (!spaceId || busy) return;
    setBusy(true);
    try {
      await deleteList(spaceId, listId);
      setConfirmDelete(false);
      await queryClient.invalidateQueries({ queryKey: ['shopping-lists', spaceId] });
      router.back();
    } catch (e) {
      setConfirmDelete(false);
      if (isApiError(e) && e.isConflict) setConflict(true);
      else setBanner(failed(e));
    } finally {
      setBusy(false);
    }
  }

  function openEdit(mode: EditMode) {
    setMenuOpen(false);
    setSheetError(null);
    setEdit(mode);
  }

  const header = selecting ? (
    <View style={[styles.header, { paddingTop: top + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Hủy chọn" style={styles.iconButton} onPress={exitSelect}>
        <Icon name="clear" />
      </Pressable>
      <View style={styles.titles}>
        <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>{`Đã chọn ${selectedIds.length}`}</Text>
        <Text style={styles.subtitle} numberOfLines={1}>{list?.name ?? ''}</Text>
      </View>
    </View>
  ) : (
    <View style={[styles.header, { paddingTop: top + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.iconButton} onPress={() => router.back()}>
        <Icon name="chevronLeft" />
      </Pressable>
      <View style={styles.titles}>
        <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>{list?.name ?? ''}</Text>
        <Text style={styles.subtitle} numberOfLines={1}>{spaceLabel}</Text>
      </View>
      {list && list.status !== 'completed' ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Trình đơn danh sách" style={styles.iconButton} onPress={() => setMenuOpen(true)}>
          <Text style={styles.menuDots}>⋮</Text>
        </Pressable>
      ) : null}
    </View>
  );

  if (!list) {
    return (
      <View style={styles.screen}>
        {header}
        {query.isError ? (
          <View style={styles.centered}>
            <Banner message={OFFLINE} />
            <Button label="Thử lại" variant="secondary" onPress={() => void query.refetch()} />
          </View>
        ) : (
          <ActivityIndicator style={styles.loading} color={colors.green.primary} />
        )}
      </View>
    );
  }

  const { done, total } = progress(items);
  const percent = total ? (done / total) * 100 : 0;
  const chip = listStatusChip(list.status);
  const sorted = [...items].sort((a, b) => rank(a.status) - rank(b.status));

  return (
    <View style={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={[styles.content, contentFrame.form, expanded && contentFrame.expanded]} keyboardShouldPersistTaps="handled">
        {banner ? <Banner message={banner} /> : null}
        {query.isError ? (
          <View style={styles.inlineError}>
            <Banner message={OFFLINE} />
            <Button label="Thử lại" variant="secondary" onPress={() => void query.refetch()} />
          </View>
        ) : null}

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Text style={styles.plannedDate}>{`Dự kiến mua: ${formatDate(list.plannedDate)}`}</Text>
            <StatusChip label={chip.label} tone={chip.tone} />
          </View>
          <Text style={styles.progressText}>{`${done}/${total} đã mua`}</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>

        {!completed && !selecting ? (
          <View style={styles.quickRow}>
            <View style={styles.quickBox}>
              <TextInput
                underlineColorAndroid="transparent"
                accessibilityLabel="Thêm nhanh"
                placeholder="Thêm nhanh: vd. 2 bó rau muống"
                placeholderTextColor={colors.gray.g03}
                value={quick}
                onChangeText={setQuick}
                onSubmitEditing={() => void quickAdd()}
                returnKeyType="done"
                editable={!adding}
                style={styles.quickInput}
              />
              <Pressable accessibilityRole="button" accessibilityLabel="Thêm" accessibilityState={{ busy: adding }} disabled={adding} style={styles.plus} onPress={() => void quickAdd()}>
                <Text style={styles.plusText}>+</Text>
              </Pressable>
            </View>
            <TextButton label="Chi tiết" onPress={() => router.push({ pathname: '/shopping-item-add', params: { listId } })} />
          </View>
        ) : null}

        {sorted.length === 0 ? (
          <Text style={styles.empty}>Chưa có mặt hàng nào. Thêm nhanh hoặc chạm “Chi tiết”.</Text>
        ) : (
          sorted.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              unit={unitName(catalog, item.unitId)}
              assigneeName={memberName(item.assigneeId)}
              buyerName={buyerOf(item.purchasedBy)}
              selectMode={selecting}
              selected={selectedIds.includes(item.id)}
              onPress={() => (selecting ? toggleSelect(item) : openItem(item))}
              onLongPress={canAssign ? () => (selecting ? undefined : startSelect(item)) : undefined}
              onToggle={!completed && !selecting ? () => toggle(item) : undefined}
            />
          ))
        )}
      </ScrollView>

      {!selecting && purchasedCount > 0 ? (
        <BottomCtaBar>
          <Button label={`Cất ${purchasedCount} mặt hàng đã mua vào tủ`} onPress={() => router.push({ pathname: '/stock-items', params: { listId } })} />
        </BottomCtaBar>
      ) : null}

      {selecting ? (
        <BottomCtaBar>
          <Button label={`Phân công (${selectedIds.length})`} disabled={selectedIds.length === 0} onPress={() => setAssignOpen(true)} />
          <TextButton label="Hủy" style={{ alignSelf: 'center' }} onPress={exitSelect} />
        </BottomCtaBar>
      ) : null}

      <AssignSheet
        visible={assignOpen}
        count={selectedIds.length}
        members={members}
        items={items.filter((i) => selectedIds.includes(i.id))}
        allItems={items}
        busy={assignBusy}
        error={assignError}
        onClose={() => setAssignOpen(false)}
        onSubmit={(userId) => void submitAssign(userId)}
      />

      <BottomSheet visible={menuOpen} title={list.name} onClose={() => setMenuOpen(false)}>
        <MenuRow label="Đổi tên" onPress={() => openEdit('name')} />
        <MenuRow label="Đổi ngày dự kiến mua" onPress={() => openEdit('date')} />
        <MenuRow label="Xóa danh sách" danger onPress={() => { setMenuOpen(false); setConfirmDelete(true); }} />
      </BottomSheet>

      {edit ? <EditListSheet mode={edit} list={list} busy={busy} error={sheetError} onClose={() => setEdit(null)} onSubmit={(patch) => void submitEdit(patch)} /> : null}

      <Dialog
        visible={confirmDelete}
        title="Xóa danh sách?"
        message={`Bạn có chắc chắn muốn xóa danh sách “${list.name}”? Các mặt hàng trong danh sách sẽ bị xóa theo.`}
        primaryLabel="Xóa danh sách"
        tone="danger"
        primaryLoading={busy}
        onPrimary={() => void removeList()}
        secondaryLabel="Hủy"
        onSecondary={() => setConfirmDelete(false)}
      />
      <Dialog
        visible={!!leaveAction && !leaveNow}
        title="Cất vào tủ ngay?"
        message="Danh sách còn mặt hàng đã mua chưa được cất vào tủ lạnh. Sau khi rời màn này, danh sách hoàn tất chỉ còn để xem."
        primaryLabel="Cất vào tủ"
        onPrimary={() => {
          setLeaveAction(null);
          router.push({ pathname: '/stock-items', params: { listId } });
        }}
        secondaryLabel="Để sau"
        onSecondary={() => {
          setLeaveNow(true);
        }}
      />
      <Dialog
        visible={noPermission}
        title="Không có quyền"
        message={SHOPPING_MSG.noPermission}
        primaryLabel="Đã hiểu"
        onPrimary={() => setNoPermission(false)}
      />
      <Dialog
        visible={conflict}
        title="Dữ liệu đã thay đổi"
        message={CONFLICT}
        primaryLabel={conflictLabel}
        onPrimary={() => {
          setConflict(false);
          setConflictLabel(RELOAD);
          void refresh();
        }}
      />
      <Dialog
        visible={!!onBehalfItem}
        title={PURCHASE_MSG.onBehalfTitle}
        message={PURCHASE_MSG.onBehalf(memberName(onBehalfItem?.assigneeId ?? null) ?? 'thành viên khác')}
        primaryLabel="Mua thay"
        onPrimary={() => {
          const target = onBehalfItem;
          setOnBehalfItem(null);
          if (target) void doPurchase(target, true);
        }}
        secondaryLabel="Hủy"
        onSecondary={() => setOnBehalfItem(null)}
      />
      <PurchaseSheet
        visible={!!purchase}
        item={purchase}
        unit={purchase ? unitName(catalog, purchase.unitId) : ''}
        busy={saveBusy}
        error={saveError}
        onClose={() => setPurchase(null)}
        onDone={(input) => void saveDetails(input)}
      />
    </View>
  );
}

/** Mặt hàng cần mua/đã phân công đứng trước; đã mua, đã nhập tủ, bỏ qua đứng sau. */
function rank(status: ShoppingItem['status']): number {
  return status === 'to_buy' || status === 'assigned' ? 0 : 1;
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
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 8, paddingBottom: 8, backgroundColor: colors.white },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  menuDots: { fontFamily: font.bold, fontSize: 20, color: colors.black },
  loading: { marginTop: 32 },
  centered: { padding: 16, gap: 12 },
  content: { padding: 16, gap: 12 },
  inlineError: { gap: 8 },
  infoRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 4 },
  infoLeft: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4, flexShrink: 1 },
  plannedDate: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.black },
  progressText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.gray.g02, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.green.primary },
  quickRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  quickBox: { flex: 1, flexDirection: 'row', alignItems: 'center', height: 50, paddingLeft: 16, paddingRight: 4, borderRadius: 12, backgroundColor: colors.gray.g01 },
  quickInput: { flex: 1, padding: 0, fontFamily: font.medium, fontSize: 16, color: colors.black },
  plus: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  plusText: { fontFamily: font.bold, fontSize: 22, color: colors.green.secondary },
  empty: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center', paddingVertical: 32 },
  menuRow: { height: 52, justifyContent: 'center', paddingHorizontal: 16 },
  pressed: { backgroundColor: colors.gray.g01 },
  menuText: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  menuDanger: { color: colors.red.dark },
});
