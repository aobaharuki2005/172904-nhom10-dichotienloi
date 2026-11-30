import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

interface Props {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  label: string;
}

/** Bộ tăng giảm số nguyên theo kit Figma (Stepper): hai nút tròn 44 và giá trị 20 đậm. */
export function Stepper({ value, min = 1, max = 20, onChange, label }: Props) {
  return (
    <View accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ now: value, min, max }} style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Giảm ${label}`} disabled={value <= min} style={[styles.button, value <= min && styles.off]} onPress={() => onChange(Math.max(min, value - 1))}>
        <Icon name="minus" size={20} color={colors.black} />
      </Pressable>
      <Text style={styles.value}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Tăng ${label}`} disabled={value >= max} style={[styles.button, value >= max && styles.off]} onPress={() => onChange(Math.min(max, value + 1))}>
        <Icon name="plus" size={20} color={colors.black} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  button: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.gray.g01, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.4 },
  value: { width: 40, textAlign: 'center', fontFamily: font.semibold, fontSize: 20, lineHeight: 28, color: colors.black },
});
