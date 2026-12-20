import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/Banner';
import { Icon } from '@/components/Icon';
import { StatusChip } from '@/components/StatusChip';
import { TextButton } from '@/components/TextButton';
import { Button } from '@/components/Button';
import { useCatalog } from '@/features/catalog/queries';
import { lotUnitPrice } from '@/features/fridge/adjust';
import { LotActions, type LotRequest } from '@/features/fridge/LotActions';
import { chipFor, daysLeft, expiryPhrase, formatLotDate, formatLotQuantity, formatLotsTotal, stateTone } from '@/features/fridge/fridge';
import { useFoodLots } from '@/features/fridge/queries';
import { LOCATION_LABEL, type StorageLocation } from '@/features/fridge/status';
import { todayVn } from '@/features/shared/format';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { contentFrame } from '@/theme/contentLayout';
import { colors, type Tone } from '@/theme/colors';
import { font } from '@/theme/typography';

const OFFLINE = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

const TONE_TEXT: Record<Tone, string> = {
  green: colors.green.dark,
  amber: colors.amber.dark,
  red: colors.red.dark,
  gray: colors.gray.g04,
};

/** Chi tiết một thực phẩm trong tủ (UC12 · A2): tổng quan và các lô, hạn sớm nhất trừ trước. */
export default function PantryFoodScreen() {
  const { foodId, dimension, name } = useLocalSearchParams<{ foodId: string; dimension: string; name: string }>();
  const { top } = useSafeAreaInsets();
  const catalog = useCatalog().data;
  const query = useFoodLots(foodId, dimension);
  useRefetchOnFocus(query.refetch);
  const [request, setRequest] = useState<LotRequest | null>(null);

  const today = todayVn();
  const lots = (query.data ?? [])
    .filter((l) => l.lifecycle === 'active')
    .sort((a, b) => (a.expiresOn < b.expiresOn ? -1 : a.expiresOn > b.expiresOn ? 1 : 0));
  const first = lots[0];
  const locations = [...new Set(lots.map((l) => l.storageLocation))] as StorageLocation[];
  const locationLine = locations.map((l) => LOCATION_LABEL[l]).join(' · ');

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.iconButton} onPress={() => router.back()}>
          <Icon name="chevronLeft" />
        </Pressable>
        <View style={styles.titleBox}>
          <Text style={styles.title} numberOfLines={2}>{name}</Text>
          {locationLine ? <Text style={styles.subtitle}>{locationLine}</Text> : null}
        </View>
      </View>

      {query.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.green.secondary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.body, contentFrame.form]}>
          {query.isError ? (
            <View style={styles.gap}>
              <Banner message={OFFLINE} />
              <TextButton label="Thử lại" onPress={() => void query.refetch()} />
            </View>
          ) : null}

          {first ? (
            <>
              <View style={styles.summary}>
                <Text style={styles.summaryLabel}>Tổng còn</Text>
                <Text style={styles.summaryTotal}>{`${formatLotsTotal(lots, catalog)} · ${lots.length} lô`}</Text>
                <Text style={[styles.summaryNearest, { color: TONE_TEXT[stateTone(first.expiryState)] }]}>
                  {`Hạn gần nhất ${formatLotDate(first.expiresOn)} · ${expiryPhrase(daysLeft(first.expiresOn, today))}`}
                </Text>
                <Button label="Đã dùng" onPress={() => setRequest({ kind: 'food-use' })} />
              </View>

              <Text style={styles.sectionTitle}>Các lô · hạn sớm nhất được trừ trước</Text>
              {lots.map((lot) => {
                const phrase = expiryPhrase(daysLeft(lot.expiresOn, today));
                const chip = chipFor(lot.expiryState);
                return (
                  <View key={lot.id} style={styles.lot}>
                    <View style={styles.lotMain}>
                      <Text style={styles.lotTitle}>{`Lô HSD ${formatLotDate(lot.expiresOn)}`}</Text>
                      <Text style={styles.lotMeta}>{[`${LOCATION_LABEL[lot.storageLocation]} · nhập ${formatLotDate(lot.purchasedOn)}`, lotUnitPrice(lot, catalog)].filter(Boolean).join(' · ')}</Text>
                      <Text style={[styles.lotPhrase, { color: TONE_TEXT[stateTone(lot.expiryState)] }]}>
                        {phrase.charAt(0).toUpperCase() + phrase.slice(1)}
                      </Text>
                    </View>
                    <View style={styles.lotRight}>
                      <Text style={styles.lotQuantity}>{formatLotQuantity(lot, catalog)}</Text>
                      <StatusChip label={chip.label} tone={chip.tone} />
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Thao tác lô HSD ${formatLotDate(lot.expiresOn)}`} hitSlop={8} style={styles.dots} onPress={() => setRequest({ kind: 'menu', lot })}>
                      <Text style={styles.dotsText}>⋮</Text>
                    </Pressable>
                  </View>
                );
              })}
            </>
          ) : query.isError ? null : (
            <Text style={styles.empty}>Thực phẩm này không còn trong tủ.</Text>
          )}
        </ScrollView>
      )}
      <LotActions request={request} lots={lots} foodName={name} onClose={() => setRequest(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  titleBox: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { paddingBottom: 32, gap: 8 },
  gap: { gap: 8, paddingHorizontal: 16, paddingTop: 16 },
  summary: { margin: 16, padding: 16, gap: 8, borderRadius: 16, backgroundColor: colors.gray.g01 },
  summaryLabel: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  summaryTotal: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, color: colors.black },
  summaryNearest: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  sectionTitle: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black, paddingHorizontal: 16, paddingTop: 8 },
  lot: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  lotMain: { flex: 1, flexShrink: 1, gap: 2 },
  lotTitle: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  lotMeta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  lotPhrase: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18 },
  dots: { width: 28, height: 40, alignItems: 'center', justifyContent: 'center' },
  dotsText: { fontFamily: font.bold, fontSize: 20, color: colors.gray.g04 },
  lotRight: { alignItems: 'flex-end', gap: 4 },
  lotQuantity: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  empty: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center', paddingTop: 48 },
});
