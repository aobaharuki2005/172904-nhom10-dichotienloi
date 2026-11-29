import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { formatDate, formatVnd } from '@/features/shared/format';
import type { ShoppingListSummary } from '@/features/shopping/shopping';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** Danh sách mới nhất trước theo ngày dự kiến mua. */
export function sortByPlannedDesc(lists: ShoppingListSummary[]): ShoppingListSummary[] {
  return [...lists].sort((a, b) => b.plannedDate.localeCompare(a.plannedDate));
}

/** Gom theo tháng của ngày dự kiến mua, giữ thứ tự đã sắp xếp. */
export function groupByMonth(lists: ShoppingListSummary[]): { label: string; lists: ShoppingListSummary[] }[] {
  const groups = new Map<string, ShoppingListSummary[]>();
  for (const l of sortByPlannedDesc(lists)) {
    const [y, m] = l.plannedDate.split('-');
    const key = `Tháng ${Number(m)}/${y}`;
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }
  return [...groups].map(([label, items]) => ({ label, lists: items }));
}

/** Lịch sử danh sách đã hoàn tất (UC08 · C1), trạng thái rỗng E08 khi chưa có danh sách nào. */
export function HistoryList({ lists, onCreate }: { lists: ShoppingListSummary[]; onCreate: () => void }) {
  if (lists.length === 0) {
    return (
      <View style={styles.empty}>
        <View style={styles.emptyIcon}>
          <Icon name="cart" size={32} color={colors.green.secondary} />
        </View>
        <Text style={styles.emptyTitle}>Chưa có danh sách nào hoàn tất</Text>
        <Text style={styles.emptyBody}>Danh sách sẽ xuất hiện ở đây khi mọi mặt hàng đã được mua hoặc bỏ qua.</Text>
        <Button label="Tạo danh sách" onPress={onCreate} style={styles.emptyButton} />
      </View>
    );
  }
  return (
    <View style={styles.groups}>
      {groupByMonth(lists).map((g) => (
        <View key={g.label} style={styles.group}>
          <Text style={styles.month}>{g.label}</Text>
          {g.lists.map((l) => (
            <Pressable
              key={l.id}
              accessibilityRole="button"
              accessibilityLabel={l.name}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() => router.push({ pathname: '/shopping-history-detail', params: { id: l.id } })}
            >
              <View style={styles.rowMain}>
                <Text style={styles.name}>{l.name}</Text>
                <Text style={styles.meta}>{`${formatDate(l.plannedDate)} · ${l.itemCount} mặt hàng`}</Text>
              </View>
              <Text style={styles.total}>{formatVnd(l.totalCost)}</Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 16 },
  group: { gap: 0 },
  month: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.gray.g04, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  pressed: { backgroundColor: colors.gray.g01 },
  rowMain: { flex: 1, gap: 2 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  total: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: colors.black },
  empty: { alignItems: 'center', gap: 12, paddingTop: 48 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.light },
  emptyTitle: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black, textAlign: 'center' },
  emptyBody: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center' },
  emptyButton: { alignSelf: 'center', paddingHorizontal: 32, marginTop: 8 },
});
