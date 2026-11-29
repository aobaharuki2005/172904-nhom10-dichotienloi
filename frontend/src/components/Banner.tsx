import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

/** Banner lỗi (nền Red/Light, chữ Red/Dark); các tông Info/Success/Warning bổ sung khi có màn dùng. */
export function Banner({ message }: { message: string }) {
  return (
    <View accessibilityRole="alert" style={styles.box}>
      <Icon name="alert" size={20} color={colors.red.dark} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.red.light },
  text: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.red.dark },
});
