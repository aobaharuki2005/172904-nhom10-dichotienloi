import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { StatusChip } from '@/components/StatusChip';
import { unitName, useCatalog } from '@/features/catalog/queries';
import { useActiveSpace } from '@/features/home/queries';
import { useSpaceDetail } from '@/features/groups/queries';
import { formatDate, formatQuantity, formatVnd } from '@/features/shared/format';
import { listStatusChip } from '@/features/fridge/status';
import { lineCost, progress, type ShoppingItem } from '@/features/shopping/shopping';
import { useShoppingList } from '@/features/shopping/queries';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

function hhmm(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Dòng phụ một mặt hàng đã mua: người mua, giờ mua, giá; bỏ phần nào thiếu dữ liệu. */
function purchaseLine(item: ShoppingItem, buyerName: string | undefined): string {
  const parts: string[] = [];
  if (buyerName) parts.push(`Đã mua bởi ${buyerName}`);
  if (item.purchasedAt) parts.push(hhmm(item.purchasedAt));
  const cost = lineCost(item);
  if (cost != null) parts.push(formatVnd(cost));
  return parts.join(' · ');
}

/** UC08 · C2 Chi tiết lịch sử: chỉ xem danh sách đã hoàn tất, có thể "Mua lại". */
export default function ShoppingHistoryDetail() {
  const { top } = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { space } = useActiveSpace();
  const catalog = useCatalog();
  const detail = useShoppingList(id);
  const members = useSpaceDetail(space?.id).data?.members ?? [];
  const list = detail.data?.list;
  const items = detail.data?.items ?? [];
  const { done, total } = progress(items);
  const chip = listStatusChip('completed');

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.back} onPress={() => router.back()}>
          <Icon name="chevronLeft" />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title}>{list?.name ?? ''}</Text>
          {space ? <Text style={styles.subtitle}>{space.name}</Text> : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {list ? (
          <>
            <View style={styles.infoRow}>
              <Text style={styles.date}>{`Mua ngày ${formatDate(list.plannedDate)}`}</Text>
              <StatusChip label={chip.label} tone={chip.tone} />
              <Text style={styles.progress}>{`${done}/${total} đã mua`}</Text>
            </View>
            <Text style={styles.hint}>Chỉ xem. Có thể sao chép thành danh sách mới bằng “Mua lại”.</Text>

            {items.map((item) => {
              const buyer = members.find((m) => m.userId === item.purchasedBy)?.fullName;
              const line = purchaseLine(item, buyer);
              return (
                <View key={item.id} style={styles.item}>
                  <View style={styles.itemMain}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    {line ? <Text style={styles.itemLine}>{line}</Text> : null}
                  </View>
                  <Text style={styles.qty}>{`${formatQuantity(item.quantity)} ${unitName(catalog.data, item.unitId)}`.trim()}</Text>
                </View>
              );
            })}

            {list.totalCost > 0 ? (
              <View style={styles.total}>
                <Text style={styles.totalLabel}>Tổng chi tiêu</Text>
                <Text style={styles.totalValue}>{formatVnd(list.totalCost)}</Text>
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {list ? (
        <BottomCtaBar>
          <Button label="Mua lại" onPress={() => router.push({ pathname: '/shopping-copy', params: { sourceId: id } })} />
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
  infoRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  date: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.black },
  progress: { marginLeft: 'auto', fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  hint: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  itemMain: { flex: 1, gap: 2 },
  itemName: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.gray.g04 },
  itemLine: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  qty: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.gray.g04 },
  total: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  totalLabel: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  totalValue: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
});
