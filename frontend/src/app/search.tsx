import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Pill } from '@/components/Pill';
import { SearchInput } from '@/components/SearchInput';
import { TextButton } from '@/components/TextButton';
import { useCatalog } from '@/features/catalog/queries';
import { FilterSheet } from '@/features/fridge/FilterSheet';
import { chipFor, EMPTY_FILTER, filterCount } from '@/features/fridge/fridge';
import { LOCATION_LABEL, type ExpiryState, type StorageLocation } from '@/features/fridge/status';
import { useReminderThreshold, useSearch } from '@/features/search/queries';
import { FoodSection, LotSection, RecipeSection } from '@/features/search/ResultSections';
import { buildLotRows, groupsLots, SEARCH_TEXT, type LotRow } from '@/features/search/rows';
import { activeFilterTags, groupResults, hasCriteria, normalizeQuery, removeFilterValue, type SearchFilter } from '@/features/search/search';
import { failureKind, GENERIC_ERROR, MSG18, MSG33 } from '@/features/shared/messages';
import { todayVn } from '@/features/shared/format';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const DEBOUNCE_MS = 300;

/** UC20 · 02–04 Kết quả tìm kiếm: ô gõ, bộ lọc loại/vị trí/hạn dùng, ba nhóm kết quả, rỗng (MSG18) và mất kết nối (MSG33). */
export default function SearchScreen() {
  const { top } = useSafeAreaInsets();
  const catalog = useCatalog().data;
  const threshold = useReminderThreshold();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState<SearchFilter>(EMPTY_FILTER);
  const [filtering, setFiltering] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setTerm(text), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [text]);

  const search = useSearch(term, filter);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = search;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const today = todayVn();
  const groups = useMemo(() => groupResults(search.items), [search.items]);
  const lotRows = useMemo(() => buildLotRows(groups.lots, catalog, today, threshold, groupsLots(filter)), [groups.lots, catalog, today, threshold, filter]);
  const criteria = hasCriteria(term, filter);
  const total = lotRows.length + groups.recipes.length + groups.foods.length;
  const tags = activeFilterTags(filter);

  const tagLabel = (group: keyof SearchFilter, value: string) => {
    if (group === 'categoryIds') return catalog?.categories.find((c) => c.id === value)?.name ?? value;
    if (group === 'locations') return LOCATION_LABEL[value as StorageLocation] ?? value;
    return chipFor(value as Exclude<ExpiryState, ''>).label;
  };
  const clearFilter = () => setFilter(EMPTY_FILTER);

  const openLot = (row: LotRow) => router.push({ pathname: '/pantry-food', params: { foodId: row.foodId, dimension: row.dimension, name: row.name } });

  const subtitle = normalizeQuery(term) ? `Áp dụng cho thực phẩm trong kết quả "${normalizeQuery(term)}"` : 'Áp dụng cho thực phẩm trong tủ lạnh';
  const pending = search.isPending && criteria;

  return (
    <View style={styles.root}>
      <View style={[styles.bar, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.iconButton} onPress={() => router.back()}>
          <Icon name="chevronLeft" />
        </Pressable>
        <View style={styles.input}>
          <SearchInput value={text} onChangeText={setText} placeholder="Tìm thực phẩm, món ăn…" accessibilityLabel="Tìm kiếm" autoFocus />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={filterCount(filter) ? `Bộ lọc, đang áp dụng ${filterCount(filter)}` : 'Bộ lọc'} style={styles.iconButton} onPress={() => setFiltering(true)}>
          <Icon name="filter" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.body, contentFrame.form]} keyboardShouldPersistTaps="handled">
        {tags.length > 0 && (
          <View style={styles.tags}>
            {tags.map((t) => (
              <Pill key={`${t.group}:${t.value}`} selected label={`${tagLabel(t.group, t.value)} ×`} accessibilityLabel={`Bỏ lọc ${tagLabel(t.group, t.value)}`} onPress={() => setFilter((f) => removeFilterValue(f, t.group, t.value))} />
            ))}
          </View>
        )}

        {!criteria ? (
          <Text style={styles.hint}>{SEARCH_TEXT.hint}</Text>
        ) : pending ? (
          <ActivityIndicator accessibilityLabel="Đang tìm" color={colors.green.primary} style={styles.loading} />
        ) : search.isError ? (
          <View style={styles.state}>
            <Text style={styles.stateText}>{failureKind(search.error) === 'offline' ? MSG33 : GENERIC_ERROR}</Text>
            <TextButton label="Thử lại" onPress={() => void search.refetch()} />
          </View>
        ) : total === 0 && !hasNextPage ? (
          <View style={styles.state}>
            <Text style={styles.stateText}>{MSG18}</Text>
            {tags.length > 0 && <TextButton label="Xóa bộ lọc" onPress={clearFilter} />}
          </View>
        ) : (
          <>
            <LotSection rows={lotRows} onPress={openLot} />
            <RecipeSection recipes={groups.recipes} onPress={(r) => router.push({ pathname: '/recipe-detail', params: { id: r.id } })} />
            <FoodSection foods={groups.foods} catalog={catalog} onPress={(food) => router.push({ pathname: '/pantry-add', params: { foodId: food.id } })} />
          </>
        )}
      </ScrollView>

      <FilterSheet
        visible={filtering}
        value={filter}
        categories={catalog?.categories ?? []}
        categoryCounts={search.filterFacets?.categoryId ?? {}}
        subtitle={subtitle}
        dimEmpty={!!search.filterFacets}
        onApply={setFilter}
        onClose={() => setFiltering(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 4, paddingRight: 8, paddingBottom: 8, backgroundColor: colors.white },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1 },
  body: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { paddingTop: 24, textAlign: 'center', fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  loading: { paddingTop: 32 },
  state: { alignItems: 'center', gap: 8, paddingTop: 32 },
  stateText: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
