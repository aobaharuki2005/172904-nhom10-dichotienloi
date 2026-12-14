import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Icon, type IconName } from '@/components/Icon';
import { MediaImage } from '@/components/MediaImage';
import { SearchBar } from '@/components/SearchBar';
import { StatusChip } from '@/components/StatusChip';
import { TabHeader } from '@/features/home/TabHeader';
import { useActiveSpace, useExpirySummary } from '@/features/home/queries';
import { AddMealSheet } from '@/features/plan/AddMealSheet';
import { useMeals, useSuggestions } from '@/features/plan/queries';
import { suggestionLabel } from '@/features/plan/suggestions';
import { todayVn } from '@/features/shared/format';
import { useShoppingLists } from '@/features/shopping/queries';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

export default function Home() {
  const { spaceId } = useActiveSpace();
  const lastFocusedSpace = useRef<string | null>(null);
  const [planning, setPlanning] = useState(false);
  const today = todayVn();
  const meals = useMeals(today, today, planning);
  const expiry = useExpirySummary();
  const lists = useShoppingLists();
  const options = lists.data ?? [];
  const current = options.find((list) => list.status === 'shopping') ?? options.find((list) => list.status === 'draft');
  const suggestions = useSuggestions({});
  const { refetch: refreshExpiry } = expiry;
  const { refetch: refreshLists } = lists;
  const { refetch: refreshSuggestions } = suggestions;
  useFocusEffect(useCallback(() => {
    if (!spaceId) return;
    if (lastFocusedSpace.current !== spaceId) {
      lastFocusedSpace.current = spaceId;
      return;
    }
    void refreshExpiry();
    void refreshLists();
    void refreshSuggestions();
  }, [spaceId, refreshExpiry, refreshLists, refreshSuggestions]));

  const lots = expiry.data?.previewLots ?? [];
  const suggested = suggestions.data?.items.slice(0, 2) ?? [];
  const remaining = current?.remainingItemCount;
  const queries = [lists, expiry, suggestions];
  const failed = queries.filter((query) => query.isError && !query.data);
  const loading = !!spaceId && queries.some((query) => query.isLoading);
  const allLoaded = queries.every((query) => query.isSuccess);
  const listSummary = remaining === undefined ? 'Mở danh sách mua sắm' :
    remaining === 0 ? 'Chưa có món cần mua' : `Còn ${remaining} món cần mua`;
  const openSuggestions = () => router.push('/recipe-suggestions');

  return (
    <View style={styles.root}>
      <TabHeader />
      <ScrollView contentContainerStyle={styles.body}>
        <SearchBar onPress={() => router.push('/search')} />
        <View style={styles.shortcuts}>
          <Shortcut label="Thêm món cần mua" icon="cart" onPress={() => {
            if (current) router.push({ pathname: '/shopping-item-add', params: { listId: current.id } });
            else router.push('/shopping');
          }} />
          <Shortcut label="Thêm vào tủ" icon="fridge" onPress={() => router.push('/pantry-add')} />
          <Shortcut label="Lên bữa" icon="calendar" onPress={() => setPlanning(true)} />
        </View>

        {failed.length > 0 ? (
          <Banner message="Chưa tải được một số nội dung." actionLabel="Thử tải lại" onAction={() => {
            failed.forEach((query) => void query.refetch());
          }} />
        ) : null}
        {loading ? <ActivityIndicator accessibilityLabel="Đang tải Trang chủ" color={colors.green.dark} /> : null}

        {current || lots.length > 0 ? (
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.heading}>Cần xử lý hôm nay</Text>
            {current ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Tiếp tục mua" style={[styles.panel, styles.row]} onPress={() => router.push({ pathname: '/shopping-list', params: { id: current.id } })}>
                <View style={styles.icon}><Icon name="cart" color={colors.green.dark} size={22} /></View>
                <View style={styles.grow}>
                  <Text style={styles.title} numberOfLines={1}>{current.name}</Text>
                  <Text style={styles.detail}>{listSummary}</Text>
                </View>
                <Icon name="chevronRight" color={colors.green.dark} />
              </Pressable>
            ) : null}
            {lots.length > 0 ? (
              <View style={styles.panel}>
                <View style={styles.row}>
                  <Icon name="alert" color={colors.amber.dark} />
                  <Text style={[styles.title, styles.grow]}>Hạn dùng trong tủ</Text>
                  <Pressable accessibilityRole="button" onPress={() => router.push('/expiring')} hitSlop={8}>
                    <Text style={styles.link}>Xem tủ</Text>
                  </Pressable>
                </View>
                {lots.map((lot) => {
                  const days = Math.round((Date.parse(lot.expiresOn) - Date.parse(today)) / 86400000);
                  const label = lot.expiryState === 'expired' ? 'Đã hết hạn' : days === 0 ? 'Hôm nay' : `Còn ${days} ngày`;
                  return (
                    <View key={lot.id} style={styles.subrow}>
                      <Text numberOfLines={1} style={[styles.detail, styles.grow]}>{lot.name}</Text>
                      <StatusChip label={label} tone={lot.expiryState === 'expired' ? 'red' : 'amber'} />
                    </View>
                  );
                })}
                {lots.some((lot) => lot.expiryState === 'expiring') ? (
                  <Pressable accessibilityRole="button" onPress={openSuggestions} style={styles.inlineAction}>
                    <Text style={styles.link}>Xem món có thể nấu</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.row}>
            <Text accessibilityRole="header" style={[styles.heading, styles.grow]}>Gợi ý món ăn</Text>
            <Pressable accessibilityRole="button" onPress={openSuggestions} hitSlop={8}>
              <Text style={styles.link}>Xem gợi ý</Text>
            </Pressable>
          </View>
          {allLoaded && suggested.length === 0 ? (
            <Text style={styles.detail}>Chưa có món gợi ý. Bạn có thể thêm thực phẩm vào tủ rồi thử lại.</Text>
          ) : null}
          {suggested.map((item) => (
            <Pressable
              key={item.recipe.id}
              accessibilityRole="button"
              accessibilityLabel={item.recipe.name}
              accessibilityHint={suggestionLabel(item)}
              style={[styles.panel, styles.row]}
              onPress={() => router.push({ pathname: '/recipe-detail', params: { id: item.recipe.id } })}
            >
              {item.recipe.imageObjectId ? <MediaImage objectId={item.recipe.imageObjectId} style={styles.recipeImage} /> : (
                <View style={styles.icon}><Icon name="recipe" size={22} color={colors.green.dark} /></View>
              )}
              <View style={styles.grow}>
                <Text style={styles.title} numberOfLines={2}>{item.recipe.name}</Text>
                <Text style={styles.detail}>{[item.recipe.cookMinutes > 0 ? `${item.recipe.cookMinutes} phút` : '', suggestionLabel(item)].filter(Boolean).join(' · ')}</Text>
              </View>
              <Icon name="chevronRight" color={colors.green.dark} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
      {planning ? (
        <AddMealSheet visible date={today} slot="dinner" slotMeals={(meals.data ?? []).filter((meal) => meal.mealSlot === 'dinner')} onClose={() => setPlanning(false)} />
      ) : null}
    </View>
  );
}

function Shortcut({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]} onPress={onPress}>
      <View style={styles.icon}><Icon name={icon} size={22} color={colors.green.dark} /></View>
      <Text style={styles.shortcutText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { alignSelf: 'center', width: '100%', maxWidth: 640, gap: 20, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 28 },
  shortcuts: { flexDirection: 'row', gap: 8 },
  shortcut: { flex: 1, minHeight: 88, alignItems: 'center', justifyContent: 'flex-start', gap: 6, borderRadius: 14, backgroundColor: '#F3F7F3', padding: 8 },
  shortcutText: { textAlign: 'center', fontFamily: font.semibold, fontSize: 12, lineHeight: 17, color: colors.green.dark },
  section: { gap: 8 },
  heading: { fontFamily: font.semibold, fontSize: 19, lineHeight: 26, color: colors.black },
  panel: { gap: 8, padding: 12, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.gray.g02 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  subrow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 30, borderTopWidth: 1, borderColor: colors.gray.g02 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.light },
  recipeImage: { width: 48, height: 48, borderRadius: 10 },
  pressed: { opacity: 0.7 },
  grow: { flex: 1 },
  title: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: colors.black },
  detail: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: colors.gray.g04 },
  link: { fontFamily: font.semibold, fontSize: 13, lineHeight: 20, color: colors.green.dark },
  inlineAction: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' },
});
