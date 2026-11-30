import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

/** Hàng thêm viền nét đứt theo kit Figma (Dashed Add Row): cao 48, dấu cộng và nhãn Green/Secondary. */
export function DashedAddRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress}>
      <Icon name="plus" size={20} color={colors.green.secondary} />
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.gray.g03 },
  pressed: { opacity: 0.6 },
  text: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.green.secondary },
});
