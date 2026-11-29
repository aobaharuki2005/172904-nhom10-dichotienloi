import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** Nút chữ nhỏ (Ghost/Small trong kit): chữ Green/Secondary 14px semibold. */
export function TextButton({ label, ...rest }: Omit<PressableProps, 'children'> & { label: string }) {
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [styles.base, pressed && styles.pressed]} {...rest}>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignSelf: 'flex-start', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100 },
  pressed: { backgroundColor: colors.green.light },
  text: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
});
