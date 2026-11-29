import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { colors } from '@/theme/colors';
import { text } from '@/theme/typography';

type Variant = 'primary' | 'secondary';

interface Props extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: Variant;
  loading?: boolean;
}

/** Nút pill theo kit Figma, kéo giãn hết chiều ngang; secondary là nút chữ không nền. */
export function Button({ label, variant = 'primary', loading, disabled: disabledProp, style, ...rest }: Props) {
  const primary = variant === 'primary';
  const disabled = disabledProp || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled}
      style={(s) => [
        styles.base,
        primary && styles.primary,
        s.pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
        disabledProp && styles.disabled,
        typeof style === 'function' ? style(s) : style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.white : colors.green.secondary} />
      ) : (
        <Text style={[text.button, { color: primary ? colors.white : colors.green.secondary }]}>{label}</Text>
      )}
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
