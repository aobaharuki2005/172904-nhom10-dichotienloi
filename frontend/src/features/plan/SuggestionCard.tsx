import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { MediaImage } from '@/components/MediaImage';
import { StatusChip } from '@/components/StatusChip';
import { colors } from '@/theme/colors';
import { contentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

import { expiringChip, missingLabel, referenceCostLabel, suggestionLabel, suggestionMeta, type SuggestedRecipe } from './suggestions';

interface Props {
  item: Pick<SuggestedRecipe, 'recipe' | 'missing' | 'expiringUsed'>;
  /** normal: "Thêm vào lịch" + "Xem công thức"; shortage (MSG31): "Thêm phần thiếu vào danh sách". */
  variant: 'normal' | 'shortage';
  onOpen: () => void;
  onAddToPlan?: () => void;
  onAddMissing?: () => void;
}

/** Thẻ món gợi ý (UC18 · 02, E02b): ảnh 56, tên, "30 phút · Dùng …", chip Đủ/Thiếu và thực phẩm sắp hết hạn, nút hành động. */
export function SuggestionCard({ item, variant, onOpen, onAddToPlan, onAddMissing }: Props) {
  const enough = item.missing.length === 0;
  const label = variant === 'shortage' ? missingLabel(item) : suggestionLabel(item);
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityLabel={item.recipe.name} style={({ pressed }) => [styles.head, pressed && styles.pressed]} onPress={onOpen}>
        <MediaImage objectId={item.recipe.imageObjectId} iconSize={24} style={styles.thumb} />
        <View style={styles.texts}>
          <Text style={styles.name}>{item.recipe.name}</Text>
          <Text style={styles.meta}>{suggestionMeta(item)}</Text>
        </View>
        <Icon name="chevronRight" size={20} color={colors.gray.g04} />
      </Pressable>
      <View style={styles.chips}>
        <StatusChip label={label} tone={enough ? 'green' : 'amber'} />
        {variant === 'normal' ? item.expiringUsed.map((f) => <StatusChip key={f.foodId} label={expiringChip(f)} tone="amber" />) : null}
      </View>
      {item.recipe.estimatedCost ? <Text style={styles.cost}>{referenceCostLabel(item.recipe.estimatedCost)}</Text> : null}
      <View style={styles.actions}>
        {variant === 'normal' ? (
          <>
            <Pressable accessibilityRole="button" accessibilityLabel={`Thêm ${item.recipe.name} vào lịch`} style={[styles.button, styles.filled]} onPress={onAddToPlan}>
              <Text style={styles.buttonText}>Thêm vào lịch</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Xem công thức ${item.recipe.name}`} style={styles.button} onPress={onOpen}>
              <Text style={styles.buttonText}>Xem công thức</Text>
            </Pressable>
          </>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={`Thêm phần thiếu của ${item.recipe.name} vào danh sách`} style={[styles.button, styles.filled]} onPress={onAddMissing}>
            <Text style={styles.buttonText}>Thêm phần thiếu vào danh sách</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 12, backgroundColor: colors.white, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 8, paddingVertical: 12 },
  pressed: { backgroundColor: colors.gray.g01 },
  thumb: { width: 68, height: 64, borderRadius: contentLayout.photoRadius },
  texts: { flex: 1, gap: 4 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 12, paddingBottom: 12 },
  cost: { paddingHorizontal: 12, paddingBottom: 12, fontFamily: font.medium, fontSize: 13, lineHeight: 18, color: colors.green.dark },
  actions: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  button: { flex: 1, minHeight: contentLayout.touchTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100 },
  filled: { backgroundColor: colors.gray.g01 },
  buttonText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.dark },
});
