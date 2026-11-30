import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

/** Banner thông báo (mặc định tông lỗi Red/Light; `info` nền Gray/01 chữ đen với icon thông tin; `success` dùng Green/Light cho MSG10; `warning` dùng Amber/Light cho MSG31). */
export function Banner({ message, tone = 'error' }: { message: string; tone?: 'error' | 'success' | 'warning' | 'info' }) {
  const isSuccess = tone === 'success';
  const isWarning = tone === 'warning';
  const isInfo = tone === 'info';
  const fg = isInfo ? colors.black : isSuccess ? colors.green.dark : isWarning ? colors.amber.dark : colors.red.dark;
  return (
    <View
      accessibilityRole={isInfo ? undefined : 'alert'}
      style={[styles.box, { backgroundColor: isInfo ? colors.gray.g01 : isSuccess ? colors.green.light : isWarning ? colors.amber.light : colors.red.light }]}
    >
      <Icon name={isInfo ? 'info' : isSuccess ? 'check' : 'alert'} size={20} color={fg} />
      <Text style={[styles.text, { color: fg }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12 },
  text: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
});
