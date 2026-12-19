import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';

/** Thanh nút cố định đáy màn: viền trên Gray/02, đệm theo vùng an toàn thay cho Home Indicator. */
export function BottomCtaBar({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return <View style={[styles.bar, { paddingBottom: Math.max(bottom, 8) + 8 }]}>
    <View style={[styles.actions, contentFrame.form]}>{children}</View>
  </View>;
}

const styles = StyleSheet.create({
  actions: { gap: 8 },
  bar: {
    paddingTop: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray.g02,
  },
});
