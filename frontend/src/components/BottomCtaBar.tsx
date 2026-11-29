import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';

/** Thanh nút cố định đáy màn: viền trên Gray/02, đệm theo vùng an toàn thay cho Home Indicator. */
export function BottomCtaBar({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return <View style={[styles.bar, { paddingBottom: Math.max(bottom, 8) + 8 }]}>{children}</View>;
}

const styles = StyleSheet.create({
  bar: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray.g02,
  },
});
