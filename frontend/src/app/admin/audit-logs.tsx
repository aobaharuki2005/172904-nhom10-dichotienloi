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
  'catalog.POST': 'Thêm mục danh mục',
  'catalog.PUT': 'Cập nhật mục danh mục',
  'catalog.DELETE': 'Xóa hoặc vô hiệu hóa mục danh mục',
  'food.approve': 'Duyệt thực phẩm',
  'food.merge': 'Gộp thực phẩm',
  'recipe_template.save': 'Lưu công thức mẫu',
  'recipe_template.delete': 'Xóa công thức mẫu',
};
const CONFIG_LABELS = new Map<string, string>(CONFIG_DEFS.map(({ key, title }) => [key, title]));

const ROLE_LABELS = { admin: 'Quản trị viên', user: 'Người dùng' };
const STATUS_LABELS = { active: 'Đang hoạt động', disabled: 'Đã khóa' };

function auditFields(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function optionalText(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function valueLabel(value: unknown, labels: Record<string, string> = {}) {
  if (value == null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Bật' : 'Tắt';
  if (typeof value === 'string') return Object.hasOwn(labels, value) ? labels[value] : value;
  return JSON.stringify(value);
}

function AuditEntry({ entry }: { entry: Audit }) {
  const before = auditFields(entry.oldValue);
  const after = auditFields(entry.newValue);
  const isUser = entry.action === 'user.update';
  const title = Object.hasOwn(ACTION_LABELS, entry.action) ? ACTION_LABELS[entry.action] : 'Hoạt động quản trị';
  const entity = isUser
    ? optionalText(before.email) ?? optionalText(before.full_name) ?? entry.entityId
    : optionalText(after.name) ?? optionalText(before.name) ?? entry.entityId;
  const changes: { key: string; label: string; before: unknown; after: unknown; labels?: Record<string, string> }[] =
    entry.action === 'config.update'
    ? Object.keys(after).map((key) => ({ key, label: CONFIG_LABELS.get(key) ?? key, before: before[key], after: after[key] }))
    : isUser ? [
      { key: 'role', label: 'Vai trò', before: before.system_role, after: after.systemRole, labels: ROLE_LABELS },
      { key: 'status', label: 'Trạng thái', before: before.status, after: after.status, labels: STATUS_LABELS },
      { key: 'reason', label: 'Lý do khóa', before: before.lock_reason ?? '', after: after.lockReason ?? '' },
    ].filter((change) => change.after !== undefined && change.before !== change.after) : [];

  return (
    <View style={styles.entry}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.detail}>{new Date(entry.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</Text>
      <Text style={styles.detail}>Người thao tác: {optionalText(entry.actorName) ?? entry.actorId}</Text>
      {entry.action !== 'config.update' && entity ? (
        <Text style={styles.detail}>{isUser ? 'Tài khoản' : 'Đối tượng'}: {entity}</Text>
      ) : null}
      {changes.map((change) => (
        <View key={change.key}>
          <Text style={styles.title}>{change.label}</Text>
          <Text style={styles.detail}>{valueLabel(change.before, change.labels)} → {valueLabel(change.after, change.labels)}</Text>
        </View>
      ))}
      {title === 'Hoạt động quản trị' ? <Text style={styles.detail}>Mã thao tác: {entry.action}</Text> : null}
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
