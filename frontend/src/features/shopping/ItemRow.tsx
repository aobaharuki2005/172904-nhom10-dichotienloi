import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { StatusChip } from '@/components/StatusChip';
import { lineCost, type ShoppingItem } from '@/features/shopping/shopping';
import { formatQuantity, formatVnd } from '@/features/shared/format';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface Props {
  item: ShoppingItem;
  unit: string;
  onPress: () => void;
}

/** Dòng mặt hàng: vòng tròn chỉ hiển thị (đánh dấu đã mua là UC09), tên, ghi chú, trạng thái và lượng. */
export function ItemRow({ item, unit, onPress }: Props) {
  const done = item.status === 'purchased' || item.status === 'stocked';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item.name} style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress}>
      <View style={[styles.circle, done && styles.circleDone]}>
        {done ? <Icon name="check" size={16} color={colors.white} /> : null}
      </View>
      <View style={styles.main}>
        <Text style={[styles.name, done && styles.nameDone]} numberOfLines={2}>{item.name}</Text>
        {item.notes ? <Text style={styles.notes} numberOfLines={2}>{item.notes}</Text> : null}
        {item.status === 'stocked' ? <StatusChip label="Đã có trong tủ" tone="gray" /> : null}
        {item.status === 'purchased' ? (
          <Text style={styles.notes}>{lineCost(item) != null ? `Đã mua · ${formatVnd(lineCost(item)!)}` : 'Đã mua'}</Text>
        ) : null}
      </View>
      <Text style={styles.quantity}>{`${formatQuantity(item.quantity)} ${unit}`.trim()}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.gray.g02, backgroundColor: colors.white },
  pressed: { backgroundColor: colors.gray.g01 },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.gray.g03, alignItems: 'center', justifyContent: 'center' },
  circleDone: { backgroundColor: colors.green.primary, borderColor: colors.green.primary },
  main: { flex: 1, gap: 4 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  nameDone: { color: colors.gray.g04, textDecorationLine: 'line-through' },
  notes: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  quantity: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
});
