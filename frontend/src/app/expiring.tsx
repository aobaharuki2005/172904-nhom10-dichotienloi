import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { useCatalog } from '@/features/catalog/queries';
import { LotActions, type LotRequest } from '@/features/fridge/LotActions';
import { FoodRow } from '@/features/fridge/FoodRow';
import { formatLotQuantity, lotSubtitle, type Lot } from '@/features/fridge/fridge';
import { useExpiringLots } from '@/features/fridge/queries';
import { useActiveSpace } from '@/features/home/queries';
import { formatDate, todayVn } from '@/features/shared/format';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const OFFLINE = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

/** UC12 · B2 Sắp hết hạn: lô sắp hết hạn và đã hết hạn của không gian đang chọn, theo thứ tự API. */
export default function ExpiringScreen() {
  const { top } = useSafeAreaInsets();
  const { space } = useActiveSpace();
  const catalog = useCatalog().data;
  const query = useExpiringLots();
  useRefetchOnFocus(query.refetch);
  const [request, setRequest] = useState<LotRequest | null>(null);
  const [requestLot, setRequestLot] = useState<Lot | null>(null);

  const today = todayVn();
  const lots = query.data?.lots ?? [];
  const expiring = lots.filter((l) => l.expiryState === 'expiring');
  const expired = lots.filter((l) => l.expiryState === 'expired');
  const spaceLabel = space?.kind === 'personal' ? 'Cá nhân' : (space?.name ?? '');
  const empty = query.isSuccess && expiring.length === 0 && expired.length === 0;

  function row(lot: Lot) {
    return (
      <View key={lot.id} style={styles.rowWrap}>
        <FoodRow
          name={lot.name}
          subtitle={lotSubtitle(lot, today, false)}
          quantity={formatLotQuantity(lot, catalog)}
          state={lot.expiryState}
          onPress={() => { setRequestLot(lot); setRequest({ kind: 'menu', lot }); }}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.iconButton} onPress={() => router.back()}>
          <Icon name="chevronLeft" />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>Sắp hết hạn</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{`${spaceLabel} · hôm nay ${formatDate(today)}`}</Text>
        </View>
      </View>

      {query.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.green.primary} />
        </View>
      ) : query.isError ? (
        <View style={styles.pad}>
          <Banner message={OFFLINE} />
          <TextButton label="Thử lại" onPress={() => void query.refetch()} />
        </View>
      ) : empty ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIcon}>
            <Icon name="check" size={32} color={colors.green.secondary} />
          </View>
          <Text style={styles.emptyTitle}>Không có thực phẩm sắp hết hạn</Text>
          <Text style={styles.emptyText}>Mọi thực phẩm trong tủ vẫn còn hạn.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          {expiring.length > 0 && (
            <View>
              <Text style={[styles.groupTitle, { color: colors.amber.dark }]}>{`Sắp hết hạn (${expiring.length})`}</Text>
              {expiring.map(row)}
            </View>
          )}
          {expired.length > 0 && (
            <View>
              <Text style={[styles.groupTitle, { color: colors.red.dark }]}>{`Đã hết hạn (${expired.length})`}</Text>
              {expired.map(row)}
            </View>
          )}
        </ScrollView>
      )}
      {!query.isLoading && !query.isError && !empty ? (
        <BottomCtaBar>
          <Button label="Gợi ý món từ thực phẩm sẵn có" variant="secondary" onPress={() => router.push('/recipe-suggestions')} />
        </BottomCtaBar>
      ) : null}
      <LotActions request={request} lots={requestLot ? [requestLot] : []} foodName={requestLot?.name ?? ''} onClose={() => setRequest(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 16, paddingBottom: 8, backgroundColor: colors.white },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  body: { paddingBottom: 24 },
  rowWrap: { paddingHorizontal: 16 },
  groupTitle: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, paddingHorizontal: 16, paddingTop: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pad: { gap: 12, paddingHorizontal: 16, paddingTop: 16 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 16 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.light },
  emptyTitle: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black, textAlign: 'center' },
  emptyText: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center' },
});
