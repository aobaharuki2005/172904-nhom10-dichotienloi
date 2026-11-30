import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

/** Thẻ "Gợi ý món ăn" trên Trang chủ, lối vào UC18 (hi-fi Trang chủ chưa vẽ, thêm theo quyết định 02/12/2026). */
export function HomeSuggestionCard({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Gợi ý món ăn" style={styles.card} onPress={onPress}>
      <Icon name="recipe" size={24} color={colors.green.secondary} />
      <View style={styles.texts}>
        <Text style={styles.title}>Gợi ý món ăn</Text>
        <Text style={styles.sub}>Từ thực phẩm sẵn có, ưu tiên thực phẩm sắp hết hạn</Text>
      </View>
      <Icon name="chevronRight" size={16} color={colors.green.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  texts: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
