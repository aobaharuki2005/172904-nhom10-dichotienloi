import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isApiError } from '@/api';
import { KeyboardAwareScrollView } from '@/components/KeyboardAwareScrollView';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { unitName, unitsOfSameDimension, useCatalog, useFoodDirectory, useFoodSuggest } from '@/features/catalog/queries';
import { ChoiceSheet, SelectBox } from '@/features/fridge/pickers';
import { createLot, isExpired, STOCK_MSG, suggestedExpiry, suggestionMeta, validateLot, type FoodSuggestion, type LotErrors, type LotForm } from '@/features/fridge/stock';
import { LOCATION_LABEL, LOCATIONS, type StorageLocation } from '@/features/fridge/status';
import { useActiveSpace } from '@/features/home/queries';
import { formatDate, todayVn } from '@/features/shared/format';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const OFFLINE = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
const GENERIC = 'Không thể lưu thực phẩm. Vui lòng thử lại.';

type Sheet = 'unit' | 'location' | 'category' | null;

/** UC11 · B Thêm thực phẩm vào tủ (nhập tay): gợi ý tên, thực phẩm mới (B3a), kiểm tra B6, xác nhận hạn đã qua (B7a). */
export default function PantryAddScreen() {
  const { top } = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { spaceId, space } = useActiveSpace();
  const catalog = useCatalog();
  const spaceLabel = space?.kind === 'personal' ? 'Cá nhân' : (space?.name ?? '');
  const today = todayVn();

  const [mode, setMode] = useState<'form' | 'newFood'>('form');
  const [form, setForm] = useState<LotForm>({
    foodId: null,
    newFood: null,
    name: '',
    quantity: '',
    unitId: null,
    location: null,
    purchasedOn: formatDate(today),
    expiresOn: '',
    expiryEdited: false,
    notes: '',
  });
  const [shelfLives, setShelfLives] = useState<Record<string, number>>({});
  const [errors, setErrors] = useState<LotErrors>({});
  const [suggestOn, setSuggestOn] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [newErrors, setNewErrors] = useState<{ name?: string; category?: string }>({});
  const [confirmExpired, setConfirmExpired] = useState<{ purchasedOn: string; expiresOn: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const { foodId: presetFoodId, unitId: presetUnitId, quantity: presetQuantity, sourceSpaceId } =
    useLocalSearchParams<{ foodId?: string; unitId?: string; quantity?: string; sourceSpaceId?: string }>();
  const directory = useFoodDirectory(spaceId).data;
  const presetDone = useRef(false);
  useEffect(() => {
    const food = presetFoodId ? directory?.[presetFoodId] : undefined;
    if (presetDone.current || !food || (sourceSpaceId && sourceSpaceId !== spaceId)) return;
    if (presetUnitId && catalog.isLoading) return;
    presetDone.current = true;
    pickFood(food);
    if (presetUnitId && presetQuantity && unitsOfSameDimension(catalog.data, food.unitId).some((unit) => unit.id === presetUnitId)) {
      setForm((current) => ({ ...current, unitId: presetUnitId, quantity: current.quantity || presetQuantity }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetFoodId, presetUnitId, presetQuantity, sourceSpaceId, spaceId, directory, catalog.data, catalog.isLoading]);

  const suggest = useFoodSuggest(spaceId, suggestOn ? form.name : '');
  const showSuggest = suggestOn && form.name.trim().length >= 2;
  const units = catalog.data?.units ?? [];
  const unitOptions = form.foodId && form.unitId ? unitsOfSameDimension(catalog.data, form.unitId) : units;

  const patch = (p: Partial<LotForm>, clear: (keyof LotErrors)[] = []) => {
    setForm((f) => ({ ...f, ...p }));
    if (clear.length) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !clear.includes(k as keyof LotErrors))));
  };

  function recomputeExpiry(purchasedText: string, location: StorageLocation | null, lives: Record<string, number>, edited: boolean) {
    if (edited || !location) return;
    const iso = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(purchasedText.trim());
    if (!iso) return;
    const purchasedIso = `${iso[3]}-${iso[2]}-${iso[1]}`;
    const exp = suggestedExpiry(purchasedIso, lives, location);
    setForm((f) => (f.expiryEdited ? f : { ...f, expiresOn: exp ? formatDate(exp) : '' }));
  }

  function onNameChange(text: string) {
    setSuggestOn(true);
    patch({ name: text, foodId: null, newFood: null }, ['food']);
  }

  function pickFood(s: FoodSuggestion) {
    const location = s.defaultLocation as StorageLocation;
    setShelfLives(s.shelfLives);
    setSuggestOn(false);
    const exp = suggestedExpiry(parsedPurchased(form.purchasedOn, today), s.shelfLives, location);
    setForm((f) => ({ ...f, name: s.name, foodId: s.id, newFood: null, unitId: s.unitId, location, expiresOn: f.expiryEdited ? f.expiresOn : exp ? formatDate(exp) : '' }));
    setErrors((e) => ({ ...e, food: undefined, unit: undefined, location: undefined, expiresOn: undefined }));
  }

  function startNewFood() {
    setNewName(form.name.trim());
    setNewErrors({});
    setSuggestOn(false);
    setMode('newFood');
  }

  function confirmNewFood() {
    const errs: { name?: string; category?: string } = {};
    if (!newName.trim()) errs.name = STOCK_MSG.required;
    if (!newCategory) errs.category = STOCK_MSG.required;
    setNewErrors(errs);
    if (errs.name || errs.category || !newCategory) return;
    setShelfLives({});
    setForm((f) => ({ ...f, name: newName.trim(), foodId: null, newFood: { name: newName.trim(), categoryId: newCategory }, unitId: f.unitId, location: f.location ?? 'chill', expiresOn: f.expiryEdited ? f.expiresOn : '' }));
    setErrors((e) => ({ ...e, food: undefined, location: undefined }));
    setMode('form');
  }

  async function save(confirmed = false) {
    if (busy || !spaceId) return;
    const checked = validateLot(form, today);
    setErrors(checked.errors);
    setBanner(null);
    if (Object.keys(checked.errors).length > 0 || !checked.purchasedOn || !checked.expiresOn) return;
    if (!confirmed && isExpired(checked.expiresOn, today)) {
      setConfirmExpired({ purchasedOn: checked.purchasedOn, expiresOn: checked.expiresOn });
      return;
    }
    setBusy(true);
    try {
      await createLot(spaceId, form, checked.purchasedOn, checked.expiresOn, isExpired(checked.expiresOn, today));
      await Promise.all(
        [['pantry'], ['pantry-totals'], ['pantry-lots'], ['food-lots'], ['search'], ['expiring-lots'], ['expiring'], ['recipe'], ['suggestions'], ['report'], ['food-suggest']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      useToastStore.getState().show(STOCK_MSG.saved);
      router.back();
    } catch (e) {
      setBanner(isApiError(e) && e.isOffline ? OFFLINE : GENERIC);
    } finally {
      setBusy(false);
    }
  }

  if (mode === 'newFood') {
    const categories = catalog.data?.categories ?? [];
    return (
      <View style={styles.screen}>
        <Header top={top} title="Thực phẩm mới" subtitle={`Thêm vào danh mục riêng của ${spaceLabel}`} onClose={() => setMode('form')} />
        <KeyboardAwareScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Field label="Tên thực phẩm *" value={newName} onChangeText={(t) => { setNewName(t); setNewErrors((e) => ({ ...e, name: undefined })); }} error={newErrors.name} maxLength={100} />
          <SelectBox label="Loại thực phẩm *" value={categories.find((c) => c.id === newCategory)?.name} error={newErrors.category} onPress={() => setSheet('category')} />
          <View style={styles.info}>
            <Icon name="alert" size={20} color={colors.gray.g04} />
            <Text style={styles.infoText}>{STOCK_MSG.newFoodInfo(spaceLabel)}</Text>
          </View>
        </KeyboardAwareScrollView>
        <BottomCtaBar>
          <Button label="Dùng thực phẩm này" onPress={confirmNewFood} />
        </BottomCtaBar>
        <ChoiceSheet
          visible={sheet === 'category'}
          title="Loại thực phẩm"
          options={categories.map((c) => ({ id: c.id, label: c.name }))}
          selectedId={newCategory}
          onSelect={(id) => { setNewCategory(id); setNewErrors((e) => ({ ...e, category: undefined })); setSheet(null); }}
          onClose={() => setSheet(null)}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header top={top} title="Thêm thực phẩm" subtitle={`Tủ lạnh · ${spaceLabel}`} onClose={() => router.back()} />
      <KeyboardAwareScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {banner ? (
          <View>
            <Banner message={banner} />
            <TextButton label="Thử lại" onPress={() => void save()} />
          </View>
        ) : null}

        <View style={styles.nameBlock}>
          <Field label="Thực phẩm *" value={form.name} onChangeText={onNameChange} error={errors.food} placeholder="Ví dụ: Sữa tươi" maxLength={100} />
          {showSuggest ? (
            <View style={styles.suggestCard}>
              {(suggest.data ?? []).map((s) => (
                <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={s.name} style={styles.suggestRow} onPress={() => pickFood(s)}>
                  <Text style={styles.suggestName}>{s.name}</Text>
                  <Text style={styles.suggestMeta}>{suggestionMeta(s, catalog.data)}</Text>
                </Pressable>
              ))}
              <Pressable accessibilityRole="button" accessibilityLabel={`Thêm thực phẩm mới “${form.name.trim()}”`} style={styles.suggestRow} onPress={startNewFood}>
                <Text style={styles.newFood}>+ Thêm thực phẩm mới “{form.name.trim()}”</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        <View style={styles.row}>
          <View style={styles.flex}>
            <Field label="Số lượng *" value={form.quantity} onChangeText={(t) => patch({ quantity: t }, ['quantity'])} keyboardType="decimal-pad" placeholder="0,5" error={errors.quantity} />
          </View>
          <View style={styles.unitCol}>
            <SelectBox label="Đơn vị *" value={form.unitId ? unitName(catalog.data, form.unitId) : undefined} error={errors.unit} onPress={() => setSheet('unit')} />
          </View>
        </View>

        <SelectBox label="Vị trí lưu trữ *" value={form.location ? LOCATION_LABEL[form.location] : undefined} error={errors.location} onPress={() => setSheet('location')} />

        <View style={styles.row}>
          <View style={styles.flex}>
            <Field
              label="Ngày mua *"
              value={form.purchasedOn}
              onChangeText={(t) => {
                patch({ purchasedOn: t }, ['purchasedOn', 'expiresOn']);
                recomputeExpiry(t, form.location, shelfLives, form.expiryEdited);
              }}
              keyboardType="numbers-and-punctuation"
              error={errors.purchasedOn}
              trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />}
            />
          </View>
          <View style={styles.flex}>
            <Field
              label="Ngày hết hạn *"
              value={form.expiresOn}
              onChangeText={(t) => patch({ expiresOn: t, expiryEdited: true }, ['expiresOn'])}
              keyboardType="numbers-and-punctuation"
              placeholder="dd/MM/yyyy"
              error={errors.expiresOn}
              hint={!form.expiryEdited && form.expiresOn ? 'đề xuất theo vị trí (BR11)' : undefined}
              trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />}
            />
          </View>
        </View>

        <Field label="Ghi chú" value={form.notes} onChangeText={(t) => patch({ notes: t }, ['notes'])} placeholder="Tối đa 200 ký tự" multiline error={errors.notes} />
      </KeyboardAwareScrollView>

      <BottomCtaBar>
        <Button label="Lưu" loading={busy} onPress={() => void save()} />
      </BottomCtaBar>

      <ChoiceSheet
        visible={sheet === 'unit'}
        title="Đơn vị"
        options={unitOptions.map((u) => ({ id: u.id, label: u.name }))}
        selectedId={form.unitId}
        onSelect={(id) => { patch({ unitId: id }, ['unit']); setSheet(null); }}
        onClose={() => setSheet(null)}
      />
      <ChoiceSheet
        visible={sheet === 'location'}
        title="Vị trí lưu trữ"
        options={LOCATIONS.map((l) => ({ id: l, label: LOCATION_LABEL[l] }))}
        selectedId={form.location}
        onSelect={(id) => {
          const loc = id as StorageLocation;
          patch({ location: loc }, ['location']);
          recomputeExpiry(form.purchasedOn, loc, shelfLives, form.expiryEdited);
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <Dialog
        visible={!!confirmExpired}
        title={STOCK_MSG.expiredTitle}
        message={confirmExpired ? STOCK_MSG.expiredBody(confirmExpired.expiresOn) : ''}
        primaryLabel="Vẫn lưu"
        tone="danger"
        onPrimary={() => {
          setConfirmExpired(null);
          void save(true);
        }}
        secondaryLabel="Sửa lại"
        onSecondary={() => setConfirmExpired(null)}
      />
    </View>
  );
}

function parsedPurchased(text: string, today: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : today;
}

function Header({ top, title, subtitle, onClose }: { top: number; title: string; subtitle: string; onClose: () => void }) {
  return (
    <View style={[styles.header, { paddingTop: top + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={onClose}>
        <Icon name="clear" size={24} color={colors.black} />
      </Pressable>
      <View style={styles.titles}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingBottom: 12 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  content: { gap: 12, padding: 16 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  unitCol: { width: 150 },
  nameBlock: { gap: 8 },
  suggestCard: { borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 12, backgroundColor: colors.white, overflow: 'hidden' },
  suggestRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 2, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  suggestName: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  suggestMeta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  newFood: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  info: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.gray.g01 },
  infoText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
