import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { text } from '@/theme/typography';

type Variant = 'primary' | 'secondary' | 'danger';

interface Props extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: Variant;
  loading?: boolean;
  icon?: IconName;
}

/** Nút pill theo kit Figma, kéo giãn hết chiều ngang; secondary là nút chữ không nền. */
export function Button({ label, variant = 'primary', loading, icon, disabled: disabledProp, style, ...rest }: Props) {
  const primary = variant !== 'secondary';
  const disabled = disabledProp || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled}
      style={(s) => [
        styles.base,
        primary && (variant === 'danger' ? styles.danger : styles.primary),
        s.pressed && (variant === 'danger' ? styles.dangerPressed : primary ? styles.primaryPressed : styles.secondaryPressed),
        disabledProp && styles.disabled,
        typeof style === 'function' ? style(s) : style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.white : colors.green.dark} />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={20} color={primary ? colors.white : colors.green.dark} /> : null}
          <Text style={[text.button, { color: primary ? colors.white : colors.green.dark, flexShrink: 1, textAlign: 'center' }]}>{label}</Text>
        </View>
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
    minHeight: contentLayout.touchTarget,
    borderRadius: contentLayout.controlRadius,
  },
  content: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primary: { backgroundColor: colors.green.dark },
  danger: { backgroundColor: colors.red.dark },
  dangerPressed: { opacity: 0.85 },
  primaryPressed: { opacity: 0.84 },
  secondaryPressed: { backgroundColor: colors.green.light },
  disabled: { opacity: 0.4 },
});
