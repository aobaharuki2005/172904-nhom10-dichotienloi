import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { colors } from '@/theme/colors';
import { text } from '@/theme/typography';

type Variant = 'primary' | 'secondary';

interface Props extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: Variant;
}

/** Nút pill theo kit Figma, kéo giãn hết chiều ngang; secondary là nút chữ không nền. */
export function Button({ label, variant = 'primary', disabled, style, ...rest }: Props) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={(s) => [
        styles.base,
        primary && styles.primary,
        s.pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
        disabled && styles.disabled,
        typeof style === 'function' ? style(s) : style,
      ]}
      {...rest}
    >
      <Text style={[text.button, { color: primary ? colors.white : colors.green.secondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 15,
    borderRadius: 100,
  },
  primary: { backgroundColor: colors.green.primary },
  primaryPressed: { backgroundColor: colors.green.secondary },
  secondaryPressed: { backgroundColor: colors.green.light },
  disabled: { opacity: 0.4 },
});
