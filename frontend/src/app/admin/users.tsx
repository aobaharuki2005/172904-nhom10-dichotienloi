import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Pill } from '@/components/Pill';
import { SearchInput } from '@/components/SearchInput';
import { StatusChip } from '@/components/StatusChip';
import { SubHeader } from '@/components/SubHeader';
import { useAdminUsers } from '@/features/admin/queries';
import { STATUS_TABS, countByTab, filterByTab, lastLoginLine, rangeLabel, statusChip, userInitial, type StatusTab } from '@/features/admin/users';
import { MSG18, MSG33 } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC24 · 01 Tài khoản người dùng: tìm theo email/họ tên (máy chủ), lọc trạng thái (máy khách), chạm một hàng mở chi tiết. */
export default function AdminUsers() {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<StatusTab>('all');
  const users = useAdminUsers(q);
  useRefetchOnFocus(users.refetch);

  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const all = users.data ?? [];
  const counts = countByTab(all);
  const shown = filterByTab(all, tab);

  return (
    <View style={styles.root}>
      <SubHeader title="Tài khoản người dùng" subtitle="Quản trị" />
      <View style={styles.top}>
        <SearchInput value={input} onChangeText={setInput} placeholder="Tìm theo email, họ tên" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {STATUS_TABS.map((t) => (
            <Pill key={t.key} label={`${t.label} (${counts[t.key]})`} selected={tab === t.key} onPress={() => setTab(t.key)} />
          ))}
        </ScrollView>
      </View>
      {users.isError ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{MSG33}</Text>
          <Button label="Thử lại" onPress={() => void users.refetch()} />
        </View>
      ) : users.isLoading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.green.primary} />
        </View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(u) => u.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>{MSG18}</Text>}
          ListFooterComponent={<Text style={styles.footer}>{rangeLabel(shown.length, shown.length)}</Text>}
          renderItem={({ item }) => {
            const chip = statusChip(item.status);
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.fullName} · ${item.email}`}
                style={styles.row}
                onPress={() => router.push({ pathname: '/admin/user', params: { id: item.id } })}
              >
                <View style={styles.avatar}>
                  <Text style={styles.initial}>{userInitial(item)}</Text>
                </View>
                <View style={styles.rowText}>
                  <Text numberOfLines={1} style={styles.name}>{`${item.fullName} · ${item.email}`}</Text>
                  <Text numberOfLines={1} style={styles.sub}>{lastLoginLine(item.lastLoginAt)}</Text>
                </View>
                <StatusChip label={chip.label} tone={chip.tone} />
              </Pressable>
            );
          }}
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.primary },
  initial: { fontFamily: font.semibold, fontSize: 16, color: colors.white },
  rowText: { flex: 1, gap: 1 },
  name: { fontFamily: font.medium, fontSize: 14, color: colors.black },
  sub: { fontFamily: font.regular, fontSize: 12, color: colors.gray.g04 },
  footer: { marginTop: 12, fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
  empty: { paddingVertical: 24, fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
  state: { flex: 1, gap: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  stateText: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
});
