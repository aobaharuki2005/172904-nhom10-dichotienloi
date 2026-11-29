import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { SubHeader } from '@/components/SubHeader';
import { GROUP_MSG, groupErrorMessage, joinGroup } from '@/features/groups/groups';
import { useFamilySpace } from '@/features/groups/queries';
import { useSpaceStore } from '@/state/space';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC06 · B4 Xác nhận tham gia: thông tin nhóm từ bước xem trước, rồi gọi G07 thật. */
export default function GroupJoinConfirm() {
  const { code, name, leader, count, max } = useLocalSearchParams<{ code: string; name: string; leader: string; count: string; max: string }>();
  const queryClient = useQueryClient();
  const { family } = useFamilySpace();
  const show = useToastStore((s) => s.show);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await joinGroup(code);
      await queryClient.invalidateQueries({ queryKey: ['spaces'] });
      useSpaceStore.getState().setSpaceId(result.id);
      show(GROUP_MSG.saved);
      router.dismissAll();
      router.replace('/(app)/home');
    } catch (e) {
      setError(groupErrorMessage(e, { currentGroupName: family?.name, maxMembers: Number(max) || undefined }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <SubHeader title="Xác nhận tham gia" />
      <View style={styles.content}>
        {error ? <Banner message={error} /> : null}
        <View style={styles.card}>
          <View style={styles.avatar}><Text style={styles.initial}>{(name ?? '').charAt(0).toUpperCase()}</Text></View>
          <Text style={styles.name}>{name}</Text>
          <View style={styles.row}><Text style={styles.label}>Trưởng nhóm</Text><Text style={styles.value}>{leader}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Thành viên</Text><Text style={styles.value}>{count}/{max}</Text></View>
        </View>
        <Text style={styles.note}>Sau khi tham gia, bạn là thành viên của nhóm. Dữ liệu trong không gian cá nhân được giữ nguyên.</Text>
      </View>
      <BottomCtaBar>
        <Button label="Tham gia" loading={loading} onPress={() => void join()} />
        <Button label="Hủy" variant="secondary" onPress={() => router.back()} />
      </BottomCtaBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flex: 1, gap: 16, padding: 16 },
  card: { gap: 12, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: colors.gray.g02 },
  avatar: { alignSelf: 'center', width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.primary },
  initial: { fontFamily: font.semibold, fontSize: 28, color: colors.white },
  name: { textAlign: 'center', fontFamily: font.bold, fontSize: 20, color: colors.black },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
  value: { fontFamily: font.semibold, fontSize: 14, color: colors.black },
  note: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
