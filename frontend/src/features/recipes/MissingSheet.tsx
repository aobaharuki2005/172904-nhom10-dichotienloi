import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { unitName, useCatalog } from '@/features/catalog/queries';
import { ChoiceSheet, SelectBox } from '@/features/fridge/pickers';
import { useActiveSpace } from '@/features/home/queries';
import { isListCompleted, listChoiceLabel, nearestOpenList, SHORTAGE_MSG } from '@/features/plan/shortage';
import { formatDate, formatQuantity, todayVn } from '@/features/shared/format';
import { failureKind, failureMessage, MSG33 } from '@/features/shared/messages';
import { useShoppingLists } from '@/features/shopping/queries';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { confirmMissing, ingredientViews, previewMissing, shortToQuantity, type Recipe } from './recipes';

const NEW = '__new__';

interface Line {
  foodId: string;
  unitId: string;
  name: string;
  optional: boolean;
  quantity: string;
  checked: boolean;
  hint: string;
}

interface Props {
  visible: boolean;
  recipe: Recipe;
  servings: number;
  names: Record<string, string>;
  allowPantryImport?: boolean;
  onClose: () => void;
}

/** UC10 · B2 Thêm phần thiếu của công thức vào danh sách mua sắm: chọn nguyên liệu, danh sách đích (có sẵn hoặc mới), E03 khác đơn vị, MSG35. */
export function MissingSheet({ visible, recipe, servings, names, allowPantryImport, onClose }: Props) {
  const { spaceId } = useActiveSpace();
  const catalog = useCatalog().data;
  const queryClient = useQueryClient();
  const lists = useShoppingLists();
  const today = todayVn();
  const [lines, setLines] = useState<Line[]>([]);
  const [unknown, setUnknown] = useState<string[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState(MSG33);
  const [target, setTarget] = useState<string>(NEW);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  async function load() {
    if (!spaceId) return;
    setState('loading');
    setBanner(null);
    try {
      const r = await previewMissing(spaceId, recipe.id, servings);
      const views = ingredientViews(recipe, catalog);
      const stateOf = (foodId: string) => views.find((v) => v.foodId === foodId)?.state;
      const next: Line[] = (r.lines ?? []).map((l) => {
        const optional = recipe.ingredients.find((i) => i.foodId === l.foodId)?.optional ?? false;
        const qty = shortToQuantity(l.shortQty);
        const unit = unitName(catalog, l.unitId);
        const why = optional ? 'Tùy chọn, không chọn sẵn' : stateOf(l.foodId) === 'none' ? 'Không có trong tủ' : 'Trong tủ không đủ';
        return { foodId: l.foodId, unitId: l.unitId, name: l.name, optional, quantity: qty, checked: !optional, hint: `Cần mua ${formatQuantity(Number(qty))} ${unit} · ${why}` };
      });
      const unresolved = recipe.ingredients.filter((i, idx) => views[idx].state === 'unknown').map((i) => i.foodId);
      setLines(next);
      setUnknown(unresolved);
      setState('ready');
      if (next.length === 0 && unresolved.length === 0) {
        onClose();
        useToastStore.getState().show(SHORTAGE_MSG.enough);
      }
    } catch (e) {
      setError(failureMessage(e));
      setState('error');
    }
  }

  useEffect(() => {
    if (visible && catalog) void load();
  }, [visible, recipe.id, servings, !!catalog]);

  useEffect(() => {
    if (!visible || !lists.data) return;
    setTarget(nearestOpenList(lists.data, today)?.id ?? NEW);
  }, [visible, lists.data]);

  const open = (lists.data ?? []).filter((l) => l.status !== 'completed');
  const options = [...open.map((l) => ({ id: l.id, label: listChoiceLabel(l, today) })), { id: NEW, label: `Tạo danh sách mới · ${formatDate(today)}` }];
  const targetLabel = options.find((o) => o.id === target)?.label ?? options[options.length - 1].label;
  const chosen = lines.filter((l) => l.checked);

  function toggle(i: number) {
    setLines((prev) => prev.map((l, j) => (j === i ? { ...l, checked: !l.checked } : l)));
  }

  async function submit() {
    if (!spaceId || busy || chosen.length === 0) return;
    setBusy(true);
    setBanner(null);
    try {
      const r = await confirmMissing(
        spaceId,
        recipe.id,
        servings,
        chosen.map((l) => ({ foodId: l.foodId, unitId: l.unitId, quantity: l.quantity })),
        target === NEW ? { plannedDate: today, name: `Mua cho ${recipe.name}` } : { listId: target },
      );
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['shopping-lists'] }), queryClient.invalidateQueries({ queryKey: ['shopping-list'] })]);
      onClose();
      const listId = r.listId ?? (target === NEW ? undefined : target);
      useToastStore.getState().show(SHORTAGE_MSG.saved, listId ? { label: 'Mở danh sách', onPress: () => router.push({ pathname: '/shopping-list', params: { id: listId } }) } : undefined);
      if (target === NEW && r.listId) router.push({ pathname: '/shopping-list', params: { id: r.listId } });
    } catch (e) {
      if (failureKind(e) === 'conflict' || isListCompleted(e)) {
        setConflict(true);
        void lists.refetch();
      } else setBanner(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function importBoughtIngredient(line: Line) {
    if (!spaceId) return;
    onClose();
    router.push({
      pathname: '/pantry-add',
      params: { foodId: line.foodId, unitId: line.unitId, quantity: line.quantity, sourceSpaceId: spaceId },
    });
  }

  return (
    <>
      <BottomSheet visible={visible} title={`Thêm phần thiếu (${servings} khẩu phần)`} subtitle={recipe.name} onClose={onClose}>
        {state === 'loading' ? (
          <ActivityIndicator style={styles.loading} color={colors.green.primary} />
        ) : state === 'error' ? (
          <View style={styles.body}>
            <Banner message={error} />
            <TextButton label="Thử lại" onPress={() => void load()} />
          </View>
        ) : (
          <View style={styles.body}>
            {banner ? <Banner message={banner} /> : null}
            <View>
              {allowPantryImport && lines.length ? <Text style={styles.sub}>Đã mua nguyên liệu? Nhập lượng thực mua và hạn dùng để lưu vào tủ.</Text> : null}
              {lines.map((l, i) => (
                <View key={`${l.foodId}-${l.unitId}`} style={styles.row}>
                  <Pressable accessibilityRole="checkbox" accessibilityLabel={l.optional ? `${l.name} (tùy chọn)` : l.name} accessibilityState={{ checked: l.checked }} hitSlop={6} onPress={() => toggle(i)}>
                    <View style={[styles.box, l.checked && styles.boxOn]}>{l.checked ? <Icon name="check" size={16} color={colors.white} /> : null}</View>
                  </Pressable>
                  <View style={styles.texts}>
                    <Text style={[styles.name, !l.checked && styles.muted]}>{l.optional ? `${l.name} (tùy chọn)` : l.name}</Text>
                    <Text style={styles.sub}>{l.hint}</Text>
                    {allowPantryImport ? (
                      <TextButton label="Nhập vào kho" accessibilityLabel={`Nhập ${l.name} vào kho`} onPress={() => importBoughtIngredient(l)} />
                    ) : null}
                  </View>
                </View>
              ))}
              {unknown.map((id) => (
                <View key={id} style={styles.row}>
                  <View style={[styles.box, styles.boxOff]} />
                  <View style={styles.texts}>
                    <Text style={[styles.name, styles.muted]}>{names[id] ?? 'Nguyên liệu chưa xác định'}</Text>
                    <Text style={styles.sub}>Chưa xác định được lượng thiếu (đơn vị không quy đổi được)</Text>
                  </View>
                </View>
              ))}
            </View>
            <SelectBox label="Thêm vào danh sách" value={targetLabel} onPress={() => setPicking(true)} />
            <Text style={styles.sub}>{open.length === 0 ? `${SHORTAGE_MSG.noOpenLists} Một danh sách mới sẽ được tạo.` : 'Mặc định: danh sách chưa hoàn tất có ngày dự kiến mua gần nhất; hoặc "Tạo danh sách mới".'}</Text>
            <Button label="Thêm" loading={busy} disabled={chosen.length === 0} onPress={() => void submit()} />
          </View>
        )}
      </BottomSheet>
      <ChoiceSheet visible={picking} title="Thêm vào danh sách" options={options} selectedId={target} onSelect={(id) => { setTarget(id); setPicking(false); }} onClose={() => setPicking(false)} />
      <Dialog visible={conflict} title={SHORTAGE_MSG.conflictTitle} message="Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục." primaryLabel={SHORTAGE_MSG.reselect} onPrimary={() => { setConflict(false); setPicking(true); }} />
    </>
  );
}

const styles = StyleSheet.create({
  loading: { marginVertical: 32 },
  body: { paddingHorizontal: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: colors.gray.g03, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green.primary, borderColor: colors.green.primary },
  boxOff: { opacity: 0.4 },
  texts: { flex: 1, gap: 2 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  muted: { color: colors.gray.g04 },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
