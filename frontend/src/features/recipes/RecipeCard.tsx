import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { MediaImage } from '@/components/MediaImage';
import { StatusChip } from '@/components/StatusChip';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { recipeCardMeta, type Recipe } from './recipes';

interface Props {
  recipe: Pick<Recipe, 'name' | 'cookMinutes' | 'servings' | 'imageObjectId'>;
  onPress: () => void;
  /** Tim yêu thích: bỏ qua (undefined) thì không vẽ nút, ví dụ công thức mẫu. */
  favorite?: boolean;
  onToggleFavorite?: () => void;
  /** Công thức mẫu: chip "Công thức mẫu" và nút "Sao chép" thay cho tim. */
  template?: boolean;
  onCopy?: () => void;
  copying?: boolean;
}

/** Thẻ công thức (UC15 · 01): ảnh 64, tên, "30 phút · 2 khẩu phần", tim hoặc nút Sao chép (công thức mẫu). */
export function RecipeCard({ recipe, onPress, favorite, onToggleFavorite, template, onCopy, copying }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={recipe.name} style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={onPress}>
      <MediaImage objectId={recipe.imageObjectId} style={styles.image} />
      <View style={styles.main}>
        <Text style={styles.name} numberOfLines={1}>{recipe.name}</Text>
        <Text style={styles.meta} numberOfLines={1}>{recipeCardMeta(recipe)}</Text>
        {template ? <StatusChip label="Công thức mẫu" tone="gray" /> : null}
      </View>
      {template ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Sao chép ${recipe.name}`} disabled={copying} style={[styles.copy, copying && styles.disabled]} onPress={onCopy}>
          <Text style={styles.copyText}>Sao chép</Text>
        </Pressable>
      ) : onToggleFavorite ? (
        <Pressable accessibilityRole="button" accessibilityLabel={favorite ? `Bỏ yêu thích ${recipe.name}` : `Yêu thích ${recipe.name}`} accessibilityState={{ selected: !!favorite }} style={styles.heart} onPress={onToggleFavorite}>
          <Icon name="heart" size={24} color={favorite ? colors.red.primary : colors.black} fill={favorite ? colors.red.primary : undefined} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  pressed: { backgroundColor: colors.gray.g01 },
  image: { width: 64, height: 64, borderRadius: 8 },
  main: { flex: 1, gap: 4 },
  name: { fontFamily: font.semibold, fontSize: 16, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
  heart: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  copy: { height: 36, paddingHorizontal: 16, borderRadius: 100, backgroundColor: colors.gray.g01, alignItems: 'center', justifyContent: 'center' },
  copyText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  disabled: { opacity: 0.5 },
});
