import { useInfiniteQuery } from '@tanstack/react-query';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { api, useSessionStore, type Schemas } from '@/api';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { SubHeader } from '@/components/SubHeader';
import { CONFIG_DEFS } from '@/features/admin/configs';
import { failureMessage } from '@/features/shared/messages';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Audit = Schemas['Audit'];
const ACTION_LABELS: Record<string, string> = {
  'config.update': 'Cập nhật cấu hình',
  'user.update': 'Cập nhật tài khoản',
};
const CONFIG_LABELS = new Map<string, string>(CONFIG_DEFS.map(({ key, title }) => [key, title]));

function AuditEntry({ entry }: { entry: Audit }) {
  const isConfig = entry.action === 'config.update';
  const oldConfig = entry.oldValue as Record<string, unknown> | null;
  const newConfig = entry.newValue as Record<string, unknown> | null;
  return (
    <View style={styles.entry}>
      <Text style={styles.title}>{ACTION_LABELS[entry.action] ?? entry.action}</Text>
      <Text style={styles.detail}>{new Date(entry.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</Text>
      <Text style={styles.detail}>Quản trị viên {entry.actorId}</Text>
      {isConfig ? Object.entries(newConfig ?? {}).map(([key, value]) => (
        <View key={key}>
          <Text style={styles.title}>{CONFIG_LABELS.get(key) ?? key}</Text>
          <Text style={styles.detail}>{JSON.stringify(oldConfig?.[key]) ?? '—'} → {JSON.stringify(value)}</Text>
        </View>
      )) : entry.entityId ? <Text style={styles.detail}>Đối tượng {entry.entityId}</Text> : null}
    </View>
  );
}

export default function AdminAuditLogs() {
  const enabled = useSessionStore((state) => state.role === 'admin');
  const logs = useInfiniteQuery({
    queryKey: ['admin', 'audit-logs'],
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => api.request<{ items: Audit[] }>({
      path: '/admin/audit-logs', query: { limit: 25, cursor: pageParam }, signal,
    }),
    getNextPageParam: (page) => page.nextCursor || undefined,
  });
  const entries = logs.data?.pages.flatMap((page) => page.data.items) ?? [];

  return (
    <View style={styles.root}>
      <SubHeader title="Nhật ký quản trị" subtitle="Quản trị" />
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.id}
        renderItem={({ item }) => <AuditEntry entry={item} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={logs.isLoading ? <ActivityIndicator color={colors.green.primary} /> : logs.isSuccess ? <Text style={styles.detail}>Chưa có hoạt động quản trị.</Text> : undefined}
        ListFooterComponent={(
          <>
            {logs.isError ? <Banner tone="warning" message={failureMessage(logs.error)} /> : null}
            {logs.isError && !logs.isFetchNextPageError ? <Button label="Thử lại" variant="secondary" onPress={() => void logs.refetch()} /> : null}
            {logs.hasNextPage ? (
              <Button label={logs.isFetchNextPageError ? 'Thử tải thêm' : 'Tải thêm'} variant="secondary" loading={logs.isFetching} onPress={() => void logs.fetchNextPage()} />
            ) : null}
          </>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  list: { padding: 16 },
  entry: { paddingVertical: 12, gap: 4, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  title: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.black },
  detail: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
