import { Pressable, StyleSheet, Text } from 'react-native';

import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

/** Ô tìm kiếm toàn cục trên Trang chủ (UC20). */
export function SearchBar({ placeholder = 'Tìm thực phẩm, món ăn…', onPress }: { placeholder?: string; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={placeholder} style={({ pressed }) => [styles.bar, pressed && styles.pressed]} onPress={onPress}>
      <Icon name="search" size={20} color={colors.gray.g04} />
      <Text style={styles.text}>{placeholder}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: contentLayout.touchTarget, paddingVertical: 8, paddingHorizontal: 14, borderRadius: contentLayout.controlRadius, backgroundColor: colors.gray.g01 },
  pressed: { opacity: 0.7 },
  text: { flex: 1, fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: colors.gray.g04 },
});
