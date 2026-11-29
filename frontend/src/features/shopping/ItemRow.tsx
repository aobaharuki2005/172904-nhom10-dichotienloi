import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { StatusChip } from '@/components/StatusChip';
import { purchaseSummary, type ShoppingItem } from '@/features/shopping/shopping';
import { formatQuantity } from '@/features/shared/format';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface Props {
  item: ShoppingItem;
  unit: string;
  assigneeName?: string;
  selectMode?: boolean;
  selected?: boolean;
  buyerName?: string;
  onPress: () => void;
  onLongPress?: () => void;
  /** Có thì vòng tròn bấm được để đánh dấu đã mua (UC09); không có thì chỉ hiển thị. */
  onToggle?: () => void;
}

/** Dòng mặt hàng: vòng tròn đánh dấu đã mua (UC09), người được giao (UC08-B), ô chọn khi phân công nhiều. */
export function ItemRow({ item, unit, assigneeName, selectMode, selected, buyerName, onPress, onLongPress, onToggle }: Props) {
  const done = item.status === 'purchased' || item.status === 'stocked';
  const assignedTo = item.status === 'assigned' && assigneeName ? assigneeName : null;
  const circle = (
    <View style={[styles.circle, done && styles.circleDone]}>
      {done ? <Icon name="check" size={16} color={colors.white} /> : null}
    </View>
  );
  return (
    <Pressable
      accessibilityRole={selectMode ? 'checkbox' : 'button'}
      accessibilityLabel={item.name}
      accessibilityState={selectMode ? { checked: !!selected } : undefined}
      style={({ pressed }) => [styles.row, selectMode && selected && styles.rowSelected, pressed && styles.pressed]}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      {selectMode ? (
        <View style={[styles.box, selected && styles.boxSelected]}>
          {selected ? <Icon name="check" size={16} color={colors.white} /> : null}
        </View>
      ) : onToggle ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`Đánh dấu ${item.name}`}
          accessibilityState={{ checked: done }}
          style={styles.toggleArea}
          onPress={onToggle}
        >
          {circle}
        </Pressable>
      ) : (
        circle
      )}
      <View style={styles.main}>
        <Text style={[styles.name, done && styles.nameDone]} numberOfLines={2}>{item.name}</Text>
        {item.notes ? <Text style={styles.notes} numberOfLines={2}>{item.notes}</Text> : null}
        {assignedTo ? <Text style={styles.notes}>{selectMode ? `Đã giao cho ${assignedTo}` : `Giao cho ${assignedTo}`}</Text> : null}
        {item.status === 'stocked' ? <StatusChip label="Đã có trong tủ" tone="gray" /> : null}
        {item.status === 'purchased' ? (
          <Text style={styles.notes}>{purchaseSummary(item, buyerName)}</Text>
        ) : null}
      </View>
      {assignedTo && !selectMode ? (
        <View style={styles.avatar} accessible={false}>
          <Text style={styles.avatarText}>{assignedTo.trim().charAt(0).toUpperCase()}</Text>
        </View>
      ) : null}
      <Text style={styles.quantity}>{`${formatQuantity(item.quantity)} ${unit}`.trim()}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.gray.g02, backgroundColor: colors.white },
  rowSelected: { backgroundColor: colors.green.light, borderRadius: 12, borderBottomWidth: 0, paddingHorizontal: 8 },
  pressed: { backgroundColor: colors.gray.g01 },
  toggleArea: { width: 48, height: 48, marginHorizontal: -12, marginVertical: -12, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.gray.g03, alignItems: 'center', justifyContent: 'center' },
  circleDone: { backgroundColor: colors.green.primary, borderColor: colors.green.primary },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: colors.gray.g03, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  boxSelected: { backgroundColor: colors.green.primary, borderColor: colors.green.primary },
  main: { flex: 1, gap: 4 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  nameDone: { color: colors.gray.g04, textDecorationLine: 'line-through' },
  notes: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.green.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.white },
  quantity: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
});
