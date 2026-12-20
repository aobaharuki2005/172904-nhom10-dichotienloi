import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { useCatalog } from '@/features/catalog/queries';
import { TabHeader } from '@/features/home/TabHeader';
import { todayVn } from '@/features/shared/format';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { colors } from '@/theme/colors';
import { contentFrame, useContentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

import { FilterSheet } from './FilterSheet';
import { FoodRow } from './FoodRow';
import { chipFor, EMPTY_FILTER, FRIDGE_MSG, filterCount, formatGroupQuantity, groupSubtitle, pantryStats, SORT_LABEL, unitHints, type PantryFilter, type SortKey } from './fridge';
import { usePantry, usePantryLots, usePantryTotals } from './queries';
import { SortSheet } from './SortSheet';
import { LOCATION_LABEL, LOCATIONS, type StorageLocation } from './status';

const MSG33 = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

/** UC12 · A1 Tab Tủ lạnh: thống kê, lọc theo vị trí, sắp xếp và bộ lọc (E01, E03–E05). */
export function FridgeTab() {
  const { expanded } = useContentLayout();
  const [sort, setSort] = useState<SortKey>('expiry');
  const [filter, setFilter] = useState<PantryFilter>(EMPTY_FILTER);
  const [sorting, setSorting] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const queryClient = useQueryClient();
  const totals = usePantryTotals();
  const pantry = usePantry(filter, sort);
  const lots = usePantryLots(filter);
  const catalog = useCatalog();
  useRefetchOnFocus(pantry.refetch, totals.refetch, lots.refetch);

  const retryAll = () => void queryClient.invalidateQueries();
  const stats = pantryStats(totals.data?.facets);
  const statsReady = !!totals.data;
  const failed = pantry.isError || totals.isError;
  const loading = !failed && (pantry.isLoading || totals.isLoading);
  const empty = totals.data?.groups.length === 0;
  const count = filterCount(filter);
  const today = todayVn();
  const hints = unitHints(lots.data ?? []);
  const categories = catalog.data?.categories ?? [];
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Loại thực phẩm';

  const removeFilter = (patch: Partial<PantryFilter>) => setFilter((f) => ({ ...f, ...patch }));

  const selectLocation = (loc: StorageLocation | null) => setFilter((f) => ({ ...f, locations: loc ? [loc] : [] }));
  const locationTabs: { key: string; label: string; loc: StorageLocation | null }[] = [
    { key: 'all', label: 'Tất cả', loc: null },
    ...LOCATIONS.map((loc) => ({ key: loc, label: LOCATION_LABEL[loc], loc })),
  ];

  const addButton = (
    <Pressable accessibilityRole="button" accessibilityLabel="Thêm thực phẩm" style={({ pressed }) => [styles.addButton, pressed && styles.pressed]} onPress={() => router.push('/pantry-add')}>
      <Text style={styles.addPlus}>+</Text>
      <Text style={styles.addText}>Thêm thực phẩm</Text>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <TabHeader title="Tủ lạnh" />
      <ScrollView contentContainerStyle={[styles.body, contentFrame.base, expanded && contentFrame.expanded]}>
        <View style={styles.stats}>
          <Stat value={statsReady ? String(stats.total) : '–'} label="lô thực phẩm" />
          <Stat value={statsReady ? String(stats.expiring) : '–'} label="sắp hết hạn" color={colors.amber.dark} />
          <Stat value={statsReady ? String(stats.expired) : '–'} label="đã hết hạn" color={colors.red.dark} />
        </View>

        {failed ? (
          <View style={styles.errorBox}>
            <Banner message={MSG33} />
            <TextButton label="Thử lại" onPress={retryAll} />
          </View>
        ) : loading ? (
          <ActivityIndicator style={styles.loading} color={colors.green.primary} />
        ) : empty ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <Icon name="fridge" size={32} color={colors.green.secondary} />
            </View>
            <Text style={styles.emptyTitle}>{FRIDGE_MSG.emptyTitle}</Text>
            <Text style={styles.emptyBody}>{FRIDGE_MSG.emptyBody}</Text>
            <View style={styles.emptyAdd}>{addButton}</View>
          </View>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
              {locationTabs.map((t) => {
                const selected = t.loc === null ? filter.locations.length === 0 : filter.locations.length === 1 && filter.locations[0] === t.loc;
                return (
                  <Pressable
                    key={t.key}
                    accessibilityRole="button"
                    accessibilityLabel={t.label}
                    accessibilityState={{ selected }}
                    style={[styles.tab, selected ? styles.tabOn : styles.tabOff]}
                    onPress={() => selectLocation(t.loc)}
                  >
                    <Text style={[styles.tabText, selected ? styles.tabTextOn : styles.tabTextOff]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {addButton}

            <View style={styles.controls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Sắp xếp: ${SORT_LABEL[sort]}`}
                style={({ pressed }) => [styles.sortButton, pressed && styles.pressed]}
                onPress={() => setSorting(true)}
              >
                <Text style={styles.sortText}>{`Sắp xếp: ${SORT_LABEL[sort]}`}</Text>
                <Icon name="chevronDown" size={16} color={colors.gray.g04} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bộ lọc"
                style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]}
                onPress={() => setFiltering(true)}
              >
                <View style={styles.burger}>
                  <View style={[styles.bar, { width: 20 }]} />
                  <View style={[styles.bar, { width: 14 }]} />
                  <View style={[styles.bar, { width: 8 }]} />
                </View>
                {count > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{count}</Text>
                  </View>
                ) : null}
              </Pressable>
            </View>

            {count > 0 ? (
              <View style={styles.activeRow}>
                {filter.categoryIds.map((id) => (
                  <ActiveTag
                    key={`c-${id}`}
                    label={`${categoryName(id)} ×`}
                    onPress={() => removeFilter({ categoryIds: filter.categoryIds.filter((x) => x !== id) })}
                  />
                ))}
                {filter.locations.map((loc) => (
                  <ActiveTag
                    key={`l-${loc}`}
                    label={`${LOCATION_LABEL[loc]} ×`}
                    onPress={() => removeFilter({ locations: filter.locations.filter((x) => x !== loc) })}
                  />
                ))}
                {filter.states.map((s) => (
                  <ActiveTag
                    key={`s-${s}`}
                    label={`${chipFor(s).label} ×`}
                    onPress={() => removeFilter({ states: filter.states.filter((x) => x !== s) })}
                  />
                ))}
              </View>
            ) : null}

            {pantry.data && pantry.data.groups.length === 0 ? (
              <View style={styles.filterEmpty}>
                <Text style={styles.filterEmptyText}>{FRIDGE_MSG.filterEmpty}</Text>
                <TextButton label="Xóa bộ lọc" onPress={() => setFilter(EMPTY_FILTER)} />
              </View>
            ) : (
              <View>
                {(pantry.data?.groups ?? []).map((g) => (
                  <FoodRow
                    key={`${g.foodId}:${g.dimension}`}
                    name={g.name}
                    imageObjectId={g.imageObjectId}
                    subtitle={groupSubtitle(g, today)}
                    quantity={formatGroupQuantity(g, hints, catalog.data)}
                    state={g.expiryState}
                    onPress={() => router.push({ pathname: '/pantry-food', params: { foodId: g.foodId, dimension: g.dimension, name: g.name } })}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <SortSheet visible={sorting} value={sort} onSelect={setSort} onClose={() => setSorting(false)} />
      <FilterSheet
        visible={filtering}
        value={filter}
        categories={categories}
        categoryCounts={totals.data?.facets.categoryId ?? {}}
        onApply={setFilter}
        onClose={() => setFiltering(false)}
      />
    </View>
  );
}

function Stat({ value, label, color = colors.black }: { value: string; label: string; color?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ActiveTag({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.activeTag, pressed && styles.pressed]} onPress={onPress}>
      <Text style={styles.activeTagText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, paddingTop: 12, paddingBottom: 24, backgroundColor: colors.white },
  stats: { flexDirection: 'row', padding: 16, borderRadius: 16, backgroundColor: colors.gray.g01 },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, color: colors.black },
  statLabel: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04, textAlign: 'center' },
  loading: { marginVertical: 24 },
  errorBox: { gap: 8, alignItems: 'flex-start' },
  emptyBox: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 16 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.green.light, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black, textAlign: 'center' },
  emptyBody: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center' },
  tabs: { gap: 8 },
  tab: { height: 40, paddingHorizontal: 16, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.green.primary },
  tabOff: { backgroundColor: colors.gray.g01 },
  tabText: { fontSize: 14, lineHeight: 20 },
  tabTextOn: { fontFamily: font.semibold, color: colors.white },
  tabTextOff: { fontFamily: font.medium, color: colors.gray.g04 },
  addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.green.primary },
  addPlus: { fontFamily: font.bold, fontSize: 22, lineHeight: 26, color: colors.green.secondary },
  addText: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.green.secondary },
  emptyAdd: { alignSelf: 'stretch', marginTop: 16 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sortButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, flexShrink: 1 },
  sortText: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04, flexShrink: 1 },
  filterButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gray.g01 },
  pressed: { opacity: 0.6 },
  burger: { gap: 4, alignItems: 'flex-start' },
  bar: { height: 2, borderRadius: 1, backgroundColor: colors.black },
  badge: { position: 'absolute', top: 0, right: 0, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.green.primary, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: font.semibold, fontSize: 11, lineHeight: 14, color: colors.white },
  activeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  activeTag: { paddingHorizontal: 12, height: 32, borderRadius: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.light, flexShrink: 1 },
  activeTagText: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.green.dark },
  filterEmpty: { alignItems: 'center', gap: 8, paddingVertical: 32 },
  filterEmptyText: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center' },
});
