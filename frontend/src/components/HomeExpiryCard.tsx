import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

interface Props {
  summary: string;
  names: string;
  onPress?: () => void;
}

/** Thẻ "Sắp hết hạn" trên Trang chủ, lối vào UC12 · B. */
export function HomeExpiryCard({ summary, names, onPress }: Props) {
  return (
    <Pressable accessibilityRole="button" style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <Icon name="alert" size={20} color={colors.amber.dark} />
        <Text style={styles.title}>Sắp hết hạn</Text>
        <Text style={styles.see}>Xem</Text>
        <Icon name="chevronRight" size={16} color={colors.green.primary} />
      </View>
      <Text style={styles.summary}>{summary}</Text>
      {names ? <Text style={styles.names}>{names}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.amber.primary, backgroundColor: colors.amber.light },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  see: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.primary },
  summary: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20, color: colors.amber.dark },
  names: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
