import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** Nút chữ nhỏ (Ghost/Small trong kit): chữ Green/Secondary 14px semibold. */
export function TextButton({ label, style, ...rest }: Omit<PressableProps, 'children'> & { label: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!rest.disabled }}
      style={(s) => [styles.base, s.pressed && styles.pressed, typeof style === 'function' ? style(s) : style]}
      {...rest}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignSelf: 'flex-start', minHeight: contentLayout.touchTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100 },
  pressed: { backgroundColor: colors.green.light },
  text: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.dark, textAlign: 'center' },
});
