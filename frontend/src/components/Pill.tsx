import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Pill chọn theo kit Figma (Tab Pill): chọn = nền Green/Primary chữ trắng đậm, chưa chọn = nền Gray/01 chữ Gray/04. */
export function Pill({ label, selected = false, onPress, disabled, style, accessibilityLabel }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled: !!disabled }}
      disabled={disabled || !onPress}
      style={[styles.pill, selected ? styles.on : styles.off, style]}
      onPress={onPress}
    >
      <Text style={selected ? styles.textOn : styles.textOff}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100, alignSelf: 'flex-start' },
  on: { backgroundColor: colors.green.primary },
  off: { backgroundColor: colors.gray.g01 },
  textOn: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.white },
  textOff: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
