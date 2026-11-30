import { StyleSheet, Text, View } from 'react-native';

import { colors, type Tone } from '@/theme/colors';
import { font } from '@/theme/typography';

export const tonePalette: Record<Tone, { bg: string; fg: string }> = {
  green: { bg: colors.green.light, fg: colors.green.dark },
  amber: { bg: colors.amber.light, fg: colors.amber.dark },
  red: { bg: colors.red.light, fg: colors.red.dark },
  gray: { bg: colors.gray.g02, fg: colors.gray.g04 },
};

/** Chip trạng thái: nền nhạt, chữ đậm cùng tông; không bao giờ chỉ dùng màu. */
export function StatusChip({ label, tone }: { label: string; tone: Tone }) {
  const p = tonePalette[tone];
  return (
    <View style={[styles.chip, { backgroundColor: p.bg }]}>
      <Text style={[styles.text, { color: p.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 100 },
  text: { fontFamily: font.semibold, fontSize: 12, lineHeight: 16 },
});
