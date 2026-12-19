import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { backOrReplace } from '@/features/shared/navigation';
import { contentFrame, contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

/** Thanh tiêu đề màn con: nút quay lại 40px và tiêu đề 18px semibold. */
export function SubHeader({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack?: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, contentFrame.form, { paddingTop: top + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.back} onPress={onBack ?? (() => backOrReplace())}>
        <Icon name="chevronLeft" />
      </Pressable>
      <View style={styles.texts}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 16, paddingBottom: 8, backgroundColor: colors.white },
  back: { width: contentLayout.touchTarget, height: contentLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
});
