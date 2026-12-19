import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { MediaImage } from '@/components/MediaImage';
import { StatusChip } from '@/components/StatusChip';
import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { recipeCardMeta, type Recipe } from './recipes';

interface Props {
  recipe: Pick<Recipe, 'name' | 'cookMinutes' | 'servings' | 'imageObjectId'>;
  onPress: () => void;
  expanded?: boolean;
  /** Tim yêu thích: bỏ qua (undefined) thì không vẽ nút, ví dụ công thức mẫu. */
  favorite?: boolean;
  onToggleFavorite?: () => void;
  /** Công thức mẫu: chip "Công thức mẫu" và nút "Sao chép" thay cho tim. */
  template?: boolean;
  onCopy?: () => void;
  copying?: boolean;
}

/** Thẻ công thức với thao tác mở món và thao tác yêu thích hoặc sao chép tách riêng. */
export function RecipeCard({ recipe, onPress, expanded, favorite, onToggleFavorite, template, onCopy, copying }: Props) {
  const hasCover = expanded && !!recipe.imageObjectId;
  return (
    <View style={[styles.card, expanded && styles.expandedCard, hasCover && styles.coverCard]}>
      <Pressable accessibilityRole="button" accessibilityLabel={recipe.name} style={({ pressed }) => [styles.link, hasCover && styles.coverLink, pressed && styles.pressed]} onPress={onPress}>
        {recipe.imageObjectId ? (
          <MediaImage objectId={recipe.imageObjectId} style={hasCover ? styles.cover : styles.image} />
        ) : (
          <View style={styles.placeholder} accessibilityElementsHidden importantForAccessibility="no">
            <Icon name="recipe" color={colors.green.dark} size={22} />
          </View>
        )}
        <View style={styles.main}>
          <Text style={styles.name} numberOfLines={2}>{recipe.name}</Text>
          <Text style={styles.meta}>{recipeCardMeta(recipe)}</Text>
          {template ? <StatusChip label="Công thức mẫu" tone="gray" /> : null}
        </View>
      </Pressable>
      {template ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Sao chép ${recipe.name}`} disabled={copying} style={[styles.copy, hasCover && styles.coverAction, copying && styles.disabled]} onPress={onCopy}>
          <Text style={styles.copyText}>Sao chép</Text>
        </Pressable>
      ) : onToggleFavorite ? (
        <Pressable accessibilityRole="button" accessibilityLabel={favorite ? `Bỏ yêu thích ${recipe.name}` : `Yêu thích ${recipe.name}`} accessibilityState={{ selected: !!favorite }} style={[styles.heart, hasCover && styles.coverAction]} onPress={onToggleFavorite}>
          <Icon name="heart" size={24} color={favorite ? colors.red.primary : colors.black} fill={favorite ? colors.red.primary : undefined} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', paddingRight: 8, borderRadius: contentLayout.panelRadius, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.gray.g02, backgroundColor: colors.white, overflow: 'hidden' },
  expandedCard: { width: '49%' },
  coverCard: { alignItems: 'stretch', flexDirection: 'column', paddingRight: 0 },
  link: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  coverLink: { flexDirection: 'column', alignItems: 'stretch' },
  coverAction: { alignSelf: 'flex-end', marginRight: 12, marginBottom: 12 },
  pressed: { backgroundColor: colors.gray.g01 },
  placeholder: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  image: { width: 64, height: 64, borderRadius: contentLayout.photoRadius },
  cover: { width: '100%', aspectRatio: 2.2, borderRadius: contentLayout.photoRadius },
  main: { flex: 1, minWidth: 0, gap: 4 },
  name: { fontFamily: font.semibold, fontSize: 16, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
  heart: { width: contentLayout.touchTarget, height: contentLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  copy: { minHeight: contentLayout.touchTarget, paddingHorizontal: 10, borderRadius: 100, backgroundColor: colors.gray.g01, alignItems: 'center', justifyContent: 'center' },
  copyText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.dark },
  disabled: { opacity: 0.5 },
});
