import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import type { Catalog } from '@/features/catalog/queries';
import { FoodRow } from '@/features/fridge/FoodRow';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { foodRowSubtitle, SEARCH_TEXT, type LotRow } from './rows';
import type { SearchFood, SearchRecipe } from './search';

export function GroupTitle({ label, count }: { label: string; count: number }) {
  return <Text style={styles.groupTitle}>{`${label} (${count})`}</Text>;
}

/** Nhóm "Trong tủ lạnh": dùng lại dòng thực phẩm của UC12. */
export function LotSection({ rows, onPress }: { rows: LotRow[]; onPress: (row: LotRow) => void }) {
  if (!rows.length) return null;
  return (
    <View>
      <GroupTitle label={SEARCH_TEXT.lots} count={rows.length} />
      {rows.map((row) => (
        <FoodRow key={row.key} name={row.name} subtitle={row.subtitle} quantity={row.quantity} state={row.state} onPress={() => onPress(row)} />
      ))}
    </View>
  );
}

/** Nhóm "Công thức": backend chỉ trả tên nên thẻ không có mô tả nguyên liệu. */
export function RecipeSection({ recipes, onPress }: { recipes: SearchRecipe[]; onPress: (recipe: SearchRecipe) => void }) {
  if (!recipes.length) return null;
  return (
    <View style={styles.section}>
      <GroupTitle label={SEARCH_TEXT.recipes} count={recipes.length} />
      <View style={styles.cards}>
        {recipes.map((r) => (
          <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.name} style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={() => onPress(r)}>
            <View style={styles.thumb}>
              <Icon name="image" size={24} color={colors.gray.g04} />
            </View>
            <Text style={styles.cardName} numberOfLines={2}>{r.name}</Text>
            <Icon name="chevronRight" size={20} color={colors.gray.g04} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Nhóm "Danh mục thực phẩm": chạm để thêm vào tủ (UC11 · B3). */
export function FoodSection({ foods, catalog, onPress }: { foods: SearchFood[]; catalog: Catalog | undefined; onPress: (food: SearchFood) => void }) {
  if (!foods.length) return null;
  return (
    <View style={styles.section}>
      <GroupTitle label={SEARCH_TEXT.foods} count={foods.length} />
      {foods.map((f) => (
        <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={f.name} style={({ pressed }) => [styles.option, pressed && styles.pressed]} onPress={() => onPress(f)}>
          <Text style={styles.optionName} numberOfLines={1}>{f.name}</Text>
          <Text style={styles.optionSub} numberOfLines={1}>{foodRowSubtitle(f, catalog)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groupTitle: { paddingTop: 4, paddingBottom: 4, fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  section: { marginTop: 8 },
  cards: { gap: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 8, paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  pressed: { backgroundColor: colors.gray.g01 },
  thumb: { width: 56, height: 56, borderRadius: 12, backgroundColor: colors.gray.g02, alignItems: 'center', justifyContent: 'center' },
  cardName: { flex: 1, fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  option: { gap: 2, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.gray.g02, backgroundColor: colors.white },
  optionName: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  optionSub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
