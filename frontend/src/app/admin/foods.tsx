import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View, ScrollView } from 'react-native';

import { Button } from '@/components/Button';
import { DashedAddRow } from '@/components/DashedAddRow';
import { Pill } from '@/components/Pill';
import { SearchInput } from '@/components/SearchInput';
import { SubHeader } from '@/components/SubHeader';
import { CatalogRow } from '@/features/admin/CatalogParts';
import { FOOD_TABS, filterFoods, foodChip, foodSubtitle, foodTabCounts, type FoodTab } from '@/features/admin/foods';
import { useAdminCategories, useAdminFoods, useAdminUnits } from '@/features/admin/queries';
import { MSG18, MSG33 } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC23 · Thực phẩm dùng chung: tìm theo tên, tab Tất cả/Chờ duyệt/Ngừng sử dụng, thêm mới và duyệt thực phẩm riêng của nhóm. */
export default function AdminFoods() {
  const foods = useAdminFoods();
  const categories = useAdminCategories();
  const units = useAdminUnits();
  useRefetchOnFocus(foods.refetch);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<FoodTab>('all');
  const all = foods.data ?? [];
  const counts = foodTabCounts(all);
  const shown = filterFoods(all, tab, q);
  return (
    <View style={styles.root}>
      <SubHeader title="Thực phẩm dùng chung" subtitle="Danh mục dùng chung" />
      <View style={styles.top}>
        <SearchInput value={q} onChangeText={setQ} placeholder="Tìm theo tên thực phẩm" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {FOOD_TABS.map((t) => (
            <Pill key={t.key} label={`${t.label} (${counts[t.key]})`} selected={tab === t.key} onPress={() => setTab(t.key)} />
          ))}
        </ScrollView>
      </View>
      {foods.isError ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{MSG33}</Text>
          <Button label="Thử lại" onPress={() => void foods.refetch()} />
        </View>
      ) : foods.isLoading ? (
        <View style={styles.state}><ActivityIndicator color={colors.green.primary} /></View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(f) => f.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={<View style={styles.add}><DashedAddRow label="Thêm thực phẩm" onPress={() => router.push('/admin/food')} /></View>}
          ListEmptyComponent={<Text style={styles.empty}>{MSG18}</Text>}
          renderItem={({ item }) => (
            <CatalogRow
              title={item.name}
              subtitle={foodSubtitle(item, categories.data ?? [], units.data ?? [])}
              chip={foodChip(item.status)}
              onPress={() => router.push({ pathname: '/admin/food', params: { id: item.id } })}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  top: { gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  tabs: { gap: 8, paddingRight: 16 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  add: { paddingTop: 8, paddingBottom: 4 },
  empty: { paddingVertical: 24, fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
  state: { flex: 1, gap: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  stateText: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
});
