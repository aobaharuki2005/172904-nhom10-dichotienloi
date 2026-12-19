import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Banner } from '@/components/Banner';
import { SegmentedControl } from '@/components/SegmentedControl';
import { StatusChip } from '@/components/StatusChip';
import { TextButton } from '@/components/TextButton';
import { TabHeader } from '@/features/home/TabHeader';
import { listStatusChip } from '@/features/fridge/status';
import { formatDate, todayVn } from '@/features/shared/format';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { useShoppingHistory, useShoppingLists } from '@/features/shopping/queries';
import type { ShoppingListSummary } from '@/features/shopping/shopping';
import { colors } from '@/theme/colors';
import { contentFrame, useContentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

import { CreateListSheet, OFFLINE_MSG } from './CreateListSheet';
import { HistoryList, sortByPlannedDesc } from './HistoryList';

type Tab = 'list' | 'history';

const TABS = [
  { value: 'list' as const, label: 'Danh sách' },
  { value: 'history' as const, label: 'Lịch sử' },
];

/** UC08 · 01 Tab Mua sắm: danh sách đang lập/đang mua và lịch sử đã hoàn tất (C1). */
export function ShoppingTab() {
  const { expanded } = useContentLayout();
  const [tab, setTab] = useState<Tab>('list');
  const [creating, setCreating] = useState(false);
  const lists = useShoppingLists();
  const history = useShoppingHistory();
  const queryClient = useQueryClient();
  const retryAll = () => void queryClient.invalidateQueries();
  useRefetchOnFocus(lists.refetch, history.refetch);
  const copySourceId = sortByPlannedDesc(history.data ?? [])[0]?.id ?? null;

  const activeQuery = tab === 'list' ? lists : history;

  return (
    <View style={styles.root}>
      <TabHeader title="Mua sắm" />
      <ScrollView contentContainerStyle={[styles.body, contentFrame.base, expanded && contentFrame.expanded]}>
        <SegmentedControl options={TABS} value={tab} onChange={setTab} />
        {tab === 'list' ? (
          lists.isLoading ? (
            <ActivityIndicator style={styles.loading} color={colors.green.primary} />
          ) : lists.isError && !lists.data ? (
            <LoadError onRetry={retryAll} />
          ) : (
            <>
              <View style={[styles.list, expanded && styles.grid]}>
                {(lists.data ?? []).map((l) => (
                  <View key={l.id} style={expanded && styles.gridItem}><ListCard list={l} /></View>
                ))}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Tạo danh sách" style={styles.addRow} onPress={() => setCreating(true)}>
                <Text style={styles.addPlus}>+</Text>
                <Text style={styles.addText}>Tạo danh sách</Text>
              </Pressable>
            </>
          )
        ) : history.isLoading ? (
          <ActivityIndicator style={styles.loading} color={colors.green.primary} />
        ) : history.isError && !history.data ? (
          <LoadError onRetry={retryAll} />
        ) : (
          <HistoryList lists={history.data ?? []} onCreate={() => setCreating(true)} />
        )}
        {activeQuery.isError && activeQuery.data ? (
          <Banner message={activeQuery.isFetchNextPageError ? 'Không thể tải thêm danh sách.' : 'Không thể cập nhật danh sách.'} />
        ) : null}
        {activeQuery.isRefetchError ? (
          <Button label="Thử cập nhật lại" variant="secondary" onPress={() => void activeQuery.refetch()} />
        ) : null}
        {activeQuery.hasNextPage ? (
          <Button
            label={activeQuery.isFetchNextPageError ? 'Thử tải thêm' : 'Tải thêm'}
            variant="secondary"
            disabled={activeQuery.isFetching}
            loading={activeQuery.isFetchingNextPage}
            onPress={() => void activeQuery.fetchNextPage({ cancelRefetch: false })}
          />
        ) : null}
      </ScrollView>
      <CreateListSheet visible={creating} onClose={() => setCreating(false)} copySourceId={copySourceId} />
    </View>
  );
}

function ListCard({ list }: { list: ShoppingListSummary }) {
  const chip = listStatusChip(list.status);
  const planned = list.plannedDate === todayVn() ? 'Hôm nay' : formatDate(list.plannedDate);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={list.name}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/shopping-list', params: { id: list.id } })}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardName} numberOfLines={1}>{list.name}</Text>
        <StatusChip label={chip.label} tone={chip.tone} />
      </View>
      <View style={styles.cardBottom}>
        <Text style={styles.meta}>{`Dự kiến mua: ${planned}`}</Text>
        <Text style={styles.count}>{`${list.itemCount} mặt hàng`}</Text>
      </View>
    </Pressable>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.errorBox}>
      <Banner message={OFFLINE_MSG} />
      <TextButton label="Thử lại" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItem: { width: '49%' },
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, paddingTop: 12, paddingBottom: 24 },
  loading: { marginVertical: 24 },
  card: { gap: 8, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  pressed: { backgroundColor: colors.gray.g01 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardName: { flex: 1, fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  meta: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  count: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  addRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.gray.g03 },
  addPlus: { fontFamily: font.semibold, fontSize: 20, lineHeight: 24, color: colors.green.secondary },
  addText: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.green.secondary },
  errorBox: { gap: 8, alignItems: 'flex-start' },
});
