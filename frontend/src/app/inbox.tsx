import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Icon } from '@/components/Icon';
import { SubHeader } from '@/components/SubHeader';
import { AI_READY_TITLE, groupByDay, formatTime, inboxKind, inboxRoute } from '@/features/account/inbox';
import { listNotifications, markNotificationsRead } from '@/features/account/account';
import type { Schemas } from '@/api';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Notification = Schemas['Notification'];
const LOAD_ERROR = 'Không thể tải thông báo. Vui lòng thử lại.';

const ICONS = {
  expiry: { icon: 'alert', size: 20, color: colors.amber.dark, bg: colors.amber.light },
  report: { icon: 'cart', size: 20, color: colors.green.dark, bg: colors.green.light },
  assignment: { icon: 'cart', size: 20, color: colors.green.dark, bg: colors.green.light },
  other: { icon: 'bell', size: 20, color: colors.green.dark, bg: colors.green.light },
} as const;

export default function Inbox() {
  const queryClient = useQueryClient();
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

  const refreshBell = () => queryClient.invalidateQueries({ queryKey: ['notifications', 'unread'] });

  async function markRead(notification: Notification) {
    if (notification.readAt !== null) return;
    const previous = items;
    setItems((current) => current.map((item) => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item));
    try {
      await markNotificationsRead([notification.id]);
      void refreshBell();
    } catch {
      setItems(previous);
    }
  }

  function open(notification: Notification) {
    void markRead(notification);
    if (notification.type === 'activity' && notification.title === AI_READY_TITLE && notification.spaceId && notification.entityId) {
      router.push({ pathname: '/ai-recommendation', params: { spaceId: notification.spaceId, jobId: notification.entityId } });
      return;
    }
    const route = inboxRoute(notification);
    if (route) router.push(route);
  }

  async function markAllRead() {
    const unread = items.filter((item) => item.readAt === null);
    if (!unread.length) return;
    const previous = items;
    const timestamp = new Date().toISOString();
    setItems((current) => current.map((item) => item.readAt === null ? { ...item, readAt: timestamp } : item));
    try {
      await markNotificationsRead(unread.map((item) => item.id));
      void refreshBell();
    } catch {
      setItems(previous);
    }
  }

  const sections = useMemo(() => groupByDay(items), [items]);
  const unreadCount = items.filter((item) => item.readAt === null).length;
  return (
    <View style={styles.root}>
      <SubHeader title="Thông báo" />
      <ScrollView contentContainerStyle={[styles.content, contentFrame.form]}>
        {unreadCount > 0 ? (
          <Pressable accessibilityRole="button" style={styles.markAll} onPress={() => void markAllRead()}>
            <Text style={styles.markAllText}>Đánh dấu tất cả đã đọc</Text>
          </Pressable>
        ) : null}
        {error ? <View style={styles.errorBlock}><Banner message={LOAD_ERROR} /><Pressable accessibilityRole="button" onPress={() => void load()}><Text style={styles.retry}>Thử lại</Text></Pressable></View> : null}
        {loading ? <ActivityIndicator accessibilityLabel="Đang tải thông báo" color={colors.green.primary} /> : null}
        {!loading && !error && items.length === 0 ? <Text style={styles.empty}>Bạn chưa có thông báo nào.</Text> : null}
        {sections.map((section) => (
          <View key={section.key}>
            <Text accessibilityRole="header" style={styles.day}>{section.label}</Text>
            {section.items.map((item) => {
              const unread = item.readAt === null;
              const look = ICONS[inboxKind(item)];
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${unread ? 'Thông báo chưa đọc' : 'Thông báo đã đọc'}: ${item.title}`}
                  onPress={() => open(item)}
                  style={[styles.row, unread && styles.unreadRow]}
                >
                  <View style={[styles.iconWrap, { backgroundColor: look.bg }]}><Icon name={look.icon} size={look.size} color={look.color} /></View>
                  <View style={styles.texts}>
                    <View style={styles.top}>
                      {unread ? <View style={styles.dot} /> : null}
                      <Text style={[styles.title, unread && styles.unreadTitle]}>{item.title}</Text>
                      <Text style={styles.date}>{formatTime(item.createdAt)}</Text>
                    </View>
                    <Text style={styles.body}>{item.body}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
        {nextCursor ? <Pressable accessibilityRole="button" style={styles.loadMore} disabled={loadingMore} onPress={() => void load(nextCursor, true)}><Text style={styles.markAllText}>{loadingMore ? 'Đang tải…' : 'Tải thêm'}</Text></Pressable> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { paddingBottom: 24 },
  markAll: { alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 16 },
  markAllText: { fontFamily: font.semibold, fontSize: 14, color: colors.green.secondary },
  errorBlock: { gap: 8, padding: 16 },
  retry: { alignSelf: 'flex-start', fontFamily: font.semibold, color: colors.green.secondary, paddingVertical: 8 },
  empty: { paddingVertical: 40, textAlign: 'center', fontFamily: font.regular, fontSize: 15, color: colors.gray.g04 },
  day: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6, fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.gray.g02, backgroundColor: colors.white },
  unreadRow: { backgroundColor: colors.green.light },
  iconWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.green.primary },
  title: { flex: 1, fontFamily: font.medium, fontSize: 15, lineHeight: 20, color: colors.black },
  unreadTitle: { fontFamily: font.semibold },
  date: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  body: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  loadMore: { alignItems: 'center', padding: 12 },
});
