import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MediaImage } from '@/components/MediaImage';
import { FoodIcon } from '@/features/food-icons/FoodIcon';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import type { FoodEntry } from './foods';

export function FoodSearchOption({ food, subtitle, onPress }: {
  food: FoodEntry;
  subtitle: string;
  onPress: () => void;
}) {
  const illustration = <FoodIcon name={food.name} size={38} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={food.name}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      {food.imageObjectId ? (
        <MediaImage objectId={food.imageObjectId} style={styles.thumb} fallback={illustration} />
      ) : <View style={styles.thumb}>{illustration}</View>}
      <View style={styles.text}>
        <Text style={styles.name}>{food.name}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  pressed: { backgroundColor: colors.gray.g01 },
  thumb: { width: 48, height: 48, borderRadius: 10, backgroundColor: colors.gray.g01, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
