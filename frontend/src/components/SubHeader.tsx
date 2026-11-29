import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

/** Thanh tiêu đề màn con: nút quay lại 40px và tiêu đề 18px semibold. */
export function SubHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: top + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.back} onPress={onBack ?? (() => router.back())}>
        <Icon name="chevronLeft" />
      </Pressable>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 16, paddingBottom: 8, backgroundColor: colors.white },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
});
