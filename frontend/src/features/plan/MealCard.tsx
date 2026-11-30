import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { StatusChip } from '@/components/StatusChip';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import type { Meal } from './plan';
import type { RecipeCheck } from './queries';

interface Props {
  meal: Meal;
  check?: RecipeCheck;
  onEdit: () => void;
  onDelete: () => void;
  /** Có thì hiện nút "Đã nấu" (món Dự kiến gắn công thức, hôm nay hoặc đã qua; UC19). */
  onCook?: () => void;
}

/** Dòng thông tin dưới tên món: số khẩu phần và đối chiếu nguyên liệu. */
export function mealInfo(meal: Pick<Meal, 'servings' | 'status' | 'recipeId' | 'skippedStock'>, check?: RecipeCheck): string {
  if (meal.status === 'cooked') return `${meal.servings} khẩu phần · ${meal.skippedStock ? 'Không trừ kho' : 'Đã trừ kho'} · Không sửa được`;
  if (!meal.recipeId) return `${meal.servings} khẩu phần · Không đối chiếu nguyên liệu`;
  if (!check || check.state === 'loading') return `${meal.servings} khẩu phần · Đang đối chiếu…`;
  if (check.state === 'error') return `${meal.servings} khẩu phần`;
  if (check.state === 'ok') return `${meal.servings} khẩu phần · Đủ nguyên liệu`;
  return `${meal.servings} khẩu phần · Thiếu ${check.shortages.length} nguyên liệu`;
}

/** Thẻ món ở chế độ ngày (UC17 · B1): Dự kiến có Sửa/Xóa, Đã nấu khóa và không sửa được; món tự do có chip "Món tự do". */
export function MealCard({ meal, check, onEdit, onDelete, onCook }: Props) {
  const cooked = meal.status === 'cooked';
  return (
    <View style={[styles.card, cooked && styles.cardCooked]}>
      <View style={styles.top}>
        <Text style={styles.name}>{meal.name}</Text>
        {cooked ? <StatusChip label="Đã nấu" tone="green" /> : !meal.recipeId ? <StatusChip label="Món tự do" tone="gray" /> : <StatusChip label="Dự kiến" tone="gray" />}
      </View>
      <View style={styles.info}>
        {cooked ? <Icon name="lock" size={16} color={colors.gray.g04} /> : null}
        <Text style={styles.infoText}>{mealInfo(meal, check)}</Text>
      </View>
      {!cooked ? (
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Sửa ${meal.name}`} style={styles.action} onPress={onEdit}>
            <Text style={styles.actionText}>Sửa</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Xóa ${meal.name}`} style={styles.action} onPress={onDelete}>
            <Text style={styles.actionText}>Xóa</Text>
          </Pressable>
          {onCook ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Đã nấu ${meal.name}`} style={styles.action} onPress={onCook}>
              <Text style={styles.actionText}>Đã nấu</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  cardCooked: { backgroundColor: colors.gray.g01 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  info: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100, backgroundColor: colors.gray.g01 },
  actionText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
});
