import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { StatusChip } from '@/components/StatusChip';
import type { Tone } from '@/theme/colors';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface RowProps {
  title: string;
  subtitle?: string;
  chip?: { label: string; tone: Tone };
  onPress: () => void;
}

/** Hàng danh mục (UC23 · 02): tên, dòng phụ tùy chọn, chip trạng thái luôn có chữ (NFR04) và mũi tên. */
export function CatalogRow({ title, subtitle, chip, onPress }: RowProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} style={styles.row} onPress={onPress}>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.title}>{title}</Text>
        {subtitle ? <Text numberOfLines={1} style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {chip ? <StatusChip label={chip.label} tone={chip.tone} /> : null}
      <Icon name="chevronRight" size={24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: font.medium, fontSize: 15, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
});
