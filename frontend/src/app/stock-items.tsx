import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, isApiError } from '@/api';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { unitName, useCatalog } from '@/features/catalog/queries';
import { FoodIcon } from '@/features/food-icons/FoodIcon';
import { chipFor, daysLeft, expiryPhrase } from '@/features/fridge/fridge';
import { ChoiceSheet, FoodPickerSheet } from '@/features/fridge/pickers';
import {
  activeDrafts,
  attachFood,
  buildDraft,
  changeLocation,
  draftTitle,
  editExpiry,
  resultLine,
  resultSubtitle,
  reviewSubtitle,
  stockItems,
  STOCK_MSG,
  hasSuggestedExpiry,
  validateDrafts,
  type FoodSuggestion,
  type StockDraft,
  type StockResult,
} from '@/features/fridge/stock';
import { LOCATION_LABEL, LOCATIONS, type ExpiryState, type StorageLocation } from '@/features/fridge/status';
import { StatusChip, tonePalette } from '@/components/StatusChip';
import { useActiveSpace } from '@/features/home/queries';
import { formatDate, formatQuantity, formatVnd, todayVn } from '@/features/shared/format';
import { useShoppingList } from '@/features/shopping/queries';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const OFFLINE = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
const GENERIC = 'Không thể cất vào tủ lạnh. Vui lòng thử lại.';

/** UC11 · A2–A3 Cất mặt hàng đã mua vào tủ lạnh: rà soát vị trí và hạn dùng (E01–E03), kết quả (E04). */
export default function StockItemsScreen() {
  const { top } = useSafeAreaInsets();
  const { listId } = useLocalSearchParams<{ listId: string }>();
  const queryClient = useQueryClient();
  const { spaceId, space } = useActiveSpace();
  const catalog = useCatalog();
  const list = useShoppingList(listId);
  const spaceLabel = space?.kind === 'personal' ? 'Cá nhân' : (space?.name ?? '');

  const [drafts, setDrafts] = useState<StockDraft[] | null>(null);
  const [results, setResults] = useState<StockResult[] | null>(null);
  const [locationFor, setLocationFor] = useState<string | null>(null);
  const [pickFor, setPickFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const built = useRef(false);

  useEffect(() => {
    if (built.current || !list.data || !spaceId) return;
    built.current = true;
    const today = todayVn();
    const purchased = list.data.items.filter((i) => i.status === 'purchased');
    void Promise.all(
      purchased.map(async (item) => {
        if (!item.foodId || item.name.trim().length < 2) return buildDraft(item, today);
        try {
          const r = await api.get<{ items: FoodSuggestion[] }>(`/spaces/${spaceId}/foods/suggest`, { q: item.name.trim(), limit: 10 });
          return buildDraft(item, today, r.data.items.find((f) => f.type === 'food' && f.id === item.foodId));
        } catch {
          return buildDraft(item, today);
        }
      }),
    ).then(setDrafts);
  }, [list.data, spaceId]);

  const update = (itemId: string, fn: (d: StockDraft) => StockDraft) => setDrafts((all) => (all ?? []).map((d) => (d.itemId === itemId ? fn(d) : d)));
  const units = catalog.data;
  const active = activeDrafts(drafts ?? []);

  async function confirm() {
    if (busy || !spaceId || !drafts) return;
    const checked = validateDrafts(drafts);
    setDrafts(checked.drafts);
    setBanner(null);
    if (!checked.ok || activeDrafts(checked.drafts).length === 0) return;
    setBusy(true);
    try {
      const r = await stockItems(spaceId, activeDrafts(checked.drafts));
      await Promise.all(
        [['shopping-list', spaceId, listId], ['shopping-lists', spaceId], ['shopping-history', spaceId], ['pantry'], ['pantry-totals'], ['pantry-lots'], ['food-lots'], ['search'], ['expiring-lots'], ['expiring'], ['recipe'], ['suggestions'], ['report']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      setResults(r);
      useToastStore.getState().show(STOCK_MSG.saved);
    } catch (e) {
      if (isApiError(e) && e.isConflict) setBanner('Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại danh sách trước khi tiếp tục.');
      else setBanner(isApiError(e) && e.isOffline ? OFFLINE : GENERIC);
    } finally {
      setBusy(false);
    }
  }

  const loadingList = list.isLoading || (!(list.isError && !list.data) && !drafts && !results);
  const empty = !!drafts && drafts.length === 0;

  if (results && drafts) {
    return <ResultView top={top} drafts={drafts} results={results} spaceLabel={spaceLabel} unitLabel={(id) => unitName(units, id)} />;
  }

  return (
    <View style={styles.screen}>
      <Header top={top} title="Cất vào tủ lạnh" subtitle={reviewSubtitle(active.length, list.data?.list.name ?? '')} />
      {list.isError && !list.data ? (
        <View style={styles.pad}>
          <Banner message={OFFLINE} />
          <TextButton label="Thử lại" onPress={() => void list.refetch()} />
        </View>
      ) : loadingList ? (
        <ActivityIndicator style={styles.loading} color={colors.green.primary} />
      ) : empty ? (
        <Text style={styles.empty}>Không có mặt hàng đã mua nào để cất vào tủ.</Text>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, contentFrame.form]} keyboardShouldPersistTaps="handled">
          {banner ? (
            <View>
              <Banner message={banner} />
              <TextButton label="Thử lại" onPress={() => void confirm()} />
            </View>
          ) : null}
          <View style={styles.info}>
            <Icon name="alert" size={20} color={colors.gray.g04} />
            <Text style={styles.infoText}>{STOCK_MSG.infoBr11}</Text>
          </View>
          {(drafts ?? []).filter((d) => !d.skipped).map((d) => (
            <DraftCard
              key={d.itemId}
              d={d}
              unit={unitName(units, d.unitId)}
              onLocation={() => setLocationFor(d.itemId)}
              onExpiry={(t) => update(d.itemId, (x) => editExpiry(x, t))}
              onSkip={() => update(d.itemId, (x) => ({ ...x, skipped: true, error: undefined }))}
              onPick={() => setPickFor(d.itemId)}
            />
          ))}
        </ScrollView>
      )}
      {drafts && !empty ? (
        <BottomCtaBar>
          <Button label="Xác nhận" loading={busy} disabled={active.length === 0} onPress={() => void confirm()} />
        </BottomCtaBar>
      ) : null}

      <ChoiceSheet
        visible={!!locationFor}
        title="Vị trí lưu trữ"
        options={LOCATIONS.map((l) => ({ id: l, label: LOCATION_LABEL[l] }))}
        selectedId={drafts?.find((d) => d.itemId === locationFor)?.location}
        onSelect={(id) => {
          if (locationFor) update(locationFor, (d) => changeLocation(d, id as StorageLocation));
          setLocationFor(null);
        }}
        onClose={() => setLocationFor(null)}
      />
      <FoodPickerSheet
        visible={!!pickFor}
        spaceId={spaceId}
        initialQuery={drafts?.find((d) => d.itemId === pickFor)?.name ?? ''}
        onPick={(food) => {
          if (pickFor) update(pickFor, (d) => attachFood(d, food));
          setPickFor(null);
        }}
        onClose={() => setPickFor(null)}
      />
    </View>
  );
}

function Header({ top, title, subtitle }: { top: number; title: string; subtitle: string }) {
  return (
    <View style={[styles.header, { paddingTop: top + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={() => router.back()}>
        <Icon name="clear" size={24} color={colors.black} />
      </Pressable>
      <View style={styles.titles}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function DraftCard({ d, unit, onLocation, onExpiry, onSkip, onPick }: { d: StockDraft; unit: string; onLocation: () => void; onExpiry: (text: string) => void; onSkip: () => void; onPick: () => void }) {
  const free = d.foodId == null;
  const meta = free
    ? `Tên tự do · Mua ${formatDate(d.purchasedOn)}`
    : `Mua ${formatDate(d.purchasedOn)}${d.cost != null ? ` · ${formatVnd(d.cost)}` : ''}`;
  const shownExpiry = /^\d{4}-\d{2}-\d{2}$/.test(d.expiresOn) ? formatDate(d.expiresOn) : d.expiresOn;
  return (
    <View style={[styles.card, free && styles.cardWarn, d.error && !free ? styles.cardError : null]}>
      <Text style={styles.cardTitle}>{draftTitle(d, unit)}</Text>
      <Text style={styles.cardMeta}>{meta}</Text>
      {free ? (
        <>
          <View style={styles.warn}>
            <Icon name="alert" size={20} color={colors.amber.dark} />
            <Text style={styles.warnText}>{STOCK_MSG.freeName}</Text>
          </View>
          <View style={styles.freeActions}>
            <View style={styles.flex}><Button label="Bỏ qua" variant="secondary" onPress={onSkip} /></View>
            <View style={styles.flex}><Button label="Chọn thực phẩm" onPress={onPick} /></View>
          </View>
        </>
      ) : (
        <>
          <View style={styles.cols}>
            <View style={styles.flex}>
              <Text style={styles.colLabel}>Vị trí</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Vị trí ${d.name}`} style={styles.select} onPress={onLocation}>
                <Text style={styles.selectText} numberOfLines={1}>{LOCATION_LABEL[d.location]}</Text>
                <Icon name="chevronDown" size={20} color={colors.gray.g04} />
              </Pressable>
            </View>
            <View style={styles.flex}>
              <Text style={styles.colLabel}>Hạn dùng</Text>
              <View style={[styles.select, d.error ? styles.selectError : null]}>
                <TextInput
                  underlineColorAndroid="transparent"
                  accessibilityLabel={`Hạn dùng ${d.name}`}
                  keyboardType="numbers-and-punctuation"
                  placeholder="dd/MM/yyyy"
                  placeholderTextColor={colors.gray.g03}
                  value={shownExpiry}
                  onChangeText={onExpiry}
                  style={styles.dateInput}
                />
                <Icon name="calendar" size={20} color={colors.gray.g04} />
              </View>
              {!d.expiryEdited && d.expiresOn ? <Text style={styles.suggested}>đề xuất theo vị trí</Text> : null}
              {!d.expiresOn ? <Text style={styles.suggested}>{hasSuggestedExpiry(d) ? 'để trống: máy chủ đề xuất' : 'chưa có hạn gợi ý: nhập ngày hết hạn'}</Text> : null}
            </View>
          </View>
          {d.error ? <Text style={styles.error}>{d.error}</Text> : null}
        </>
      )}
    </View>
  );
}

const TONE_TEXT = tonePalette;

function ResultView({ top, drafts, results, spaceLabel, unitLabel }: { top: number; drafts: StockDraft[]; results: StockResult[]; spaceLabel: string; unitLabel: (id: string) => string }) {
  const today = todayVn();
  const rows = results
    .map((r) => ({ r, d: drafts.find((d) => d.itemId === r.itemId) }))
    .filter((x): x is { r: StockResult; d: StockDraft } => !!x.d)
    .sort((a, b) => (a.r.expiresOn < b.r.expiresOn ? -1 : 1));
  const existing = results.some((r) => r.outcome === 'already_stocked');
  return (
    <View style={styles.screen}>
      <Header top={top} title="Đã cất vào tủ lạnh" subtitle={resultSubtitle(results, spaceLabel)} />
      <ScrollView contentContainerStyle={[styles.content, contentFrame.form]}>
        {rows.map(({ r, d }) => {
          const state = (r.expiryState ?? 'fresh') as ExpiryState;
          const chip = r.outcome === 'already_stocked' ? { label: 'Đã có trong tủ', tone: 'gray' as const } : chipFor(state);
          const p = TONE_TEXT[chip.tone === 'gray' ? 'gray' : chip.tone];
          const expiring = state === 'expiring' || state === 'expired';
          const left = daysLeft(r.expiresOn, today);
          const line2 = r.outcome === 'already_stocked' ? null : `${expiryPhrase(left).replace(/^./, (c) => c.toUpperCase())}${expiring && left >= 0 ? ' – nên dùng sớm' : ''}`;
          return (
            <View key={r.itemId} style={[styles.resultCard, expiring && styles.resultCardWarn]}>
              <View style={[styles.tile, { backgroundColor: p.bg }]}>
                <FoodIcon name={d.name} size={44} testID={`stock-icon-${d.itemId}`} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.resultName}>{d.name}</Text>
                <Text style={[styles.resultSub, expiring && { color: colors.amber.dark }]}>{resultLine(d.location, r.expiresOn)}</Text>
                {line2 ? <Text style={[styles.resultSub, expiring && { color: colors.amber.dark }]}>{line2}</Text> : null}
                <StatusChip label={chip.label} tone={chip.tone} />
              </View>
              <Text style={styles.resultQty}>{`${formatQuantity(d.quantity)} ${unitLabel(d.unitId)}`.trim()}</Text>
            </View>
          );
        })}
        {existing ? (
          <View style={styles.info}>
            <Icon name="alert" size={20} color={colors.gray.g04} />
            <Text style={styles.infoText}>{STOCK_MSG.alreadyStocked}</Text>
          </View>
        ) : null}
      </ScrollView>
      <BottomCtaBar>
        <Button
          label="Xem tủ lạnh"
          onPress={() => {
            router.dismissAll();
            router.replace('/(app)/fridge');
          }}
        />
        <Button label="Về danh sách" variant="secondary" onPress={() => router.back()} />
      </BottomCtaBar>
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
  pad: { padding: 16, gap: 8 },
  loading: { marginTop: 32 },
  empty: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center', padding: 32 },
  content: { padding: 16, gap: 12 },
  flex: { flex: 1 },
  info: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.gray.g01 },
  infoText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  card: { gap: 8, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  cardWarn: { borderColor: colors.amber.primary, borderWidth: 1.5 },
  cardError: { borderColor: colors.red.primary },
  cardTitle: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  cardMeta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  warn: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.amber.light },
  warnText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.amber.dark },
  freeActions: { flexDirection: 'row', gap: 8 },
  cols: { flexDirection: 'row', gap: 12 },
  colLabel: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04, marginBottom: 6 },
  select: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 50, paddingLeft: 12, paddingRight: 8, borderRadius: 8, backgroundColor: colors.gray.g01, borderWidth: 1, borderColor: 'transparent' },
  selectError: { borderColor: colors.red.primary },
  selectText: { flex: 1, fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  dateInput: { flex: 1, padding: 0, fontFamily: font.medium, fontSize: 16, color: colors.black },
  suggested: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04, marginTop: 4 },
  error: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.red.dark },
  resultCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.gray.g02 },
  resultCardWarn: { borderColor: colors.amber.primary, borderWidth: 1.5 },
  tile: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  resultName: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  resultSub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  resultQty: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
});
