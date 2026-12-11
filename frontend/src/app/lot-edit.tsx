import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, isApiError } from '@/api';
import { KeyboardAwareScrollView } from '@/components/KeyboardAwareScrollView';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { unitName, useCatalog } from '@/features/catalog/queries';
import { ADJUST_MSG, fetchLot, lotPatch, lotToForm, patchLot, relocationOffer, validateLotEdit, type LotEditErrors, type LotEditForm } from '@/features/fridge/adjust';
import { ChoiceSheet, SelectBox } from '@/features/fridge/pickers';
import type { FoodSuggestion } from '@/features/fridge/stock';
import { LOCATION_LABEL, LOCATIONS, type StorageLocation } from '@/features/fridge/status';
import { useActiveSpace } from '@/features/home/queries';
import { formatDate, todayVn } from '@/features/shared/format';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const OFFLINE = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
const GENERIC = 'Không thể lưu thay đổi. Vui lòng thử lại.';

/** UC13 · A Sửa lô: số lượng còn lại, vị trí, hạn dùng, ghi chú; đổi vị trí hỏi cập nhật hạn (E01). */
export default function LotEditScreen() {
  const { top } = useSafeAreaInsets();
  const { lotId } = useLocalSearchParams<{ lotId: string }>();
  const queryClient = useQueryClient();
  const { spaceId } = useActiveSpace();
  const catalog = useCatalog().data;
  const [lot, setLot] = useState<Awaited<ReturnType<typeof fetchLot>> | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [form, setForm] = useState<LotEditForm | null>(null);
  const [errors, setErrors] = useState<LotEditErrors>({});
  const [locationOpen, setLocationOpen] = useState(false);
  const [offer, setOffer] = useState<{ message: string; expiresOn: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const shelf = useRef<Record<string, number> | null>(null);

  async function load() {
    if (!spaceId || !lotId) return;
    setLoadFailed(false);
    try {
      const l = await fetchLot(spaceId, lotId);
      setLot(l);
      setForm(lotToForm(l));
    } catch {
      setLoadFailed(true);
    }
  }
  useEffect(() => {
    void load();
  }, [spaceId, lotId]);

  async function onLocation(id: string) {
    setLocationOpen(false);
    if (!lot || !form) return;
    const location = id as StorageLocation;
    if (location === form.location) return;
    setForm({ ...form, location });
    try {
      if (!shelf.current && spaceId) {
        const r = await api.get<{ items: FoodSuggestion[] }>(`/spaces/${spaceId}/foods/suggest`, { q: lot.name.trim(), limit: 10 });
        shelf.current = r.data.items.find((f) => f.type === 'food' && f.id === lot.foodId)?.shelfLives ?? {};
      }
    } catch {
      shelf.current = {};
    }
    const o = relocationOffer(lot.name, location, shelf.current ?? {}, todayVn());
    if (o) setOffer({ message: o.message, expiresOn: o.expiresOn });
  }

  async function save() {
    if (busy || !spaceId || !lot || !form) return;
    const v = validateLotEdit(form, lot, catalog);
    setErrors(v.errors);
    setBanner(null);
    if (Object.keys(v.errors).length > 0 || v.remaining === undefined || !v.expiresOn) return;
    const patch = lotPatch(lot, form, v.remaining, v.expiresOn);
    if (Object.keys(patch).length === 0) {
      router.back();
      return;
    }
    setBusy(true);
    try {
      await patchLot(spaceId, lot.id, lot.version, patch);
      await Promise.all([['pantry'], ['pantry-totals'], ['pantry-lots'], ['food-lots'], ['search'], ['expiring-lots'], ['expiring'], ['recipe'], ['suggestions'], ['report']].map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      useToastStore.getState().show(ADJUST_MSG.saved);
      router.back();
    } catch (e) {
      if (isApiError(e) && e.isConflict) setConflict(true);
      else setBanner(isApiError(e) && e.isOffline ? OFFLINE : GENERIC);
    } finally {
      setBusy(false);
    }
  }

  const set = (p: Partial<LotEditForm>, clear: (keyof LotEditErrors)[] = []) => {
    setForm((f) => (f ? { ...f, ...p } : f));
    if (clear.length) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !clear.includes(k as keyof LotEditErrors))));
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={() => router.back()}>
          <Icon name="clear" size={24} color={colors.black} />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title}>{lot ? `Sửa lô · ${lot.name}` : 'Sửa lô'}</Text>
          {lot ? <Text style={styles.subtitle}>{`Lô HSD ${formatDate(lot.expiresOn)} · ${LOCATION_LABEL[lot.storageLocation]}`}</Text> : null}
        </View>
      </View>

      {loadFailed ? (
        <View style={styles.content}>
          <Banner message={OFFLINE} />
          <TextButton label="Thử lại" onPress={() => void load()} />
        </View>
      ) : !lot || !form ? (
        <ActivityIndicator style={styles.loading} color={colors.green.primary} />
      ) : (
        <>
          <KeyboardAwareScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {banner ? (
              <View>
                <Banner message={banner} />
                <TextButton label="Thử lại" onPress={() => void save()} />
              </View>
            ) : null}
            <View style={styles.info}>
              <Icon name="alert" size={20} color={colors.gray.g04} />
              <Text style={styles.infoText}>{ADJUST_MSG.readOnly}</Text>
            </View>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Field label="Số lượng còn lại *" value={form.remaining} onChangeText={(t) => set({ remaining: t }, ['remaining'])} keyboardType="decimal-pad" error={errors.remaining} />
              </View>
              <View style={styles.flex}>
                <Field label="Đơn vị" value={unitName(catalog, lot.unitId)} editable={false} />
              </View>
            </View>
            <SelectBox label="Vị trí lưu trữ *" value={LOCATION_LABEL[form.location]} onPress={() => setLocationOpen(true)} />
            <View style={styles.row}>
              <View style={styles.flex}>
                <Field label="Ngày mua" value={formatDate(lot.purchasedOn)} editable={false} trailing={<Icon name="calendar" size={20} color={colors.gray.g03} />} />
              </View>
              <View style={styles.flex}>
                <Field
                  label="Ngày hết hạn *"
                  value={form.expiresOn}
                  onChangeText={(t) => set({ expiresOn: t }, ['expiresOn'])}
                  keyboardType="numbers-and-punctuation"
                  error={errors.expiresOn}
                  trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />}
                />
              </View>
            </View>
            <Field label="Ghi chú" value={form.notes} onChangeText={(t) => set({ notes: t }, ['notes'])} placeholder="Tối đa 200 ký tự" multiline error={errors.notes} />
          </KeyboardAwareScrollView>
          <BottomCtaBar>
            <Button label="Lưu" loading={busy} onPress={() => void save()} />
          </BottomCtaBar>
        </>
      )}

      <ChoiceSheet
        visible={locationOpen}
        title="Vị trí lưu trữ"
        options={LOCATIONS.map((l) => ({ id: l, label: LOCATION_LABEL[l] }))}
        selectedId={form?.location}
        onSelect={(id) => void onLocation(id)}
        onClose={() => setLocationOpen(false)}
      />
      <Dialog
        visible={!!offer}
        title="Cập nhật ngày hết hạn?"
        message={offer?.message ?? ''}
        primaryLabel="Cập nhật hạn"
        onPrimary={() => {
          if (offer) set({ expiresOn: formatDate(offer.expiresOn) }, ['expiresOn']);
          setOffer(null);
        }}
        secondaryLabel="Giữ hạn cũ"
        onSecondary={() => setOffer(null)}
      />
      <Dialog
        visible={conflict}
        title="Dữ liệu đã thay đổi"
        message="Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục."
        primaryLabel="Tải lại"
        onPrimary={() => {
          setConflict(false);
          void load();
        }}
      />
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
  loading: { marginTop: 32 },
  content: { gap: 12, padding: 16 },
  info: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.gray.g01 },
  infoText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  flex: { flex: 1 },
});
