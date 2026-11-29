import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { SubHeader } from '@/components/SubHeader';
import { listNotifications, markNotificationsRead } from '@/features/account/account';
import type { Schemas } from '@/api';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Notification = Schemas['Notification'];
const LOAD_ERROR = 'Không thể tải thông báo. Vui lòng thử lại.';

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

export default function Inbox() {
  const [items, setItems] = useState<Notification[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async (cursor?: string, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(false);
    try {
      const result = await listNotifications(cursor);
      setItems((current) => append ? [...current, ...result.items] : result.items);
      setNextCursor(result.nextCursor ?? null);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function markRead(notification: Notification) {
    if (notification.readAt !== null) return;
    const previous = items;
    setItems((current) => current.map((item) => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item));
    try {
      await markNotificationsRead([notification.id]);
    } catch {
      setItems(previous);
    }
  }

  async function markAllRead() {
    const unread = items.filter((item) => item.readAt === null);
    if (!unread.length) return;
    const previous = items;
    const timestamp = new Date().toISOString();
    setItems((current) => current.map((item) => item.readAt === null ? { ...item, readAt: timestamp } : item));
    try {
      await markNotificationsRead(unread.map((item) => item.id));
    } catch {
      setItems(previous);
    }
  }

  const unreadCount = items.filter((item) => item.readAt === null).length;
  return (
    <View style={styles.root}>
      <SubHeader title="Thông báo" />
      <ScrollView contentContainerStyle={styles.content}>
        {unreadCount > 0 ? (
          <Pressable accessibilityRole="button" style={styles.markAll} onPress={() => void markAllRead()}>
            <Text style={styles.markAllText}>Đánh dấu tất cả đã đọc</Text>
          </Pressable>
        ) : null}
        {error ? <View style={styles.errorBlock}><Banner message={LOAD_ERROR} /><Pressable accessibilityRole="button" onPress={() => void load()}><Text style={styles.retry}>Thử lại</Text></Pressable></View> : null}
        {loading ? <ActivityIndicator accessibilityLabel="Đang tải thông báo" color={colors.green.primary} /> : null}
        {!loading && !error && items.length === 0 ? <Text style={styles.empty}>Bạn chưa có thông báo nào.</Text> : null}
        {items.map((item) => {
          const unread = item.readAt === null;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`${unread ? 'Thông báo chưa đọc' : 'Thông báo đã đọc'}: ${item.title}`}
              onPress={() => void markRead(item)}
              style={[styles.row, unread && styles.unreadRow]}
            >
              <View style={styles.rowHeader}><Text style={[styles.title, unread && styles.unreadTitle]}>{item.title}</Text><Text style={styles.date}>{formatCreatedAt(item.createdAt)}</Text></View>
              <Text style={styles.body}>{item.body}</Text>
              <Text style={styles.type}>{item.type}</Text>
            </Pressable>
          );
        })}
        {nextCursor ? <Pressable accessibilityRole="button" style={styles.loadMore} disabled={loadingMore} onPress={() => void load(nextCursor, true)}><Text style={styles.markAllText}>{loadingMore ? 'Đang tải…' : 'Tải thêm'}</Text></Pressable> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 16, gap: 12 },
  markAll: { alignSelf: 'flex-end', paddingVertical: 8 },
  markAllText: { fontFamily: font.semibold, fontSize: 14, color: colors.green.secondary },
  errorBlock: { gap: 8 },
  retry: { alignSelf: 'flex-start', fontFamily: font.semibold, color: colors.green.secondary, paddingVertical: 8 },
  empty: { paddingVertical: 40, textAlign: 'center', fontFamily: font.regular, fontSize: 15, color: colors.gray.g04 },
  row: { padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white, gap: 8 },
  unreadRow: { backgroundColor: '#F2FAF4', borderColor: '#CBE6D1' },
  rowHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colors.black },
  unreadTitle: { fontFamily: font.semibold },
  date: { fontFamily: font.regular, fontSize: 12, color: colors.gray.g04 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  type: { fontFamily: font.regular, fontSize: 12, color: colors.gray.g04 },
  loadMore: { alignItems: 'center', padding: 12 },
});
