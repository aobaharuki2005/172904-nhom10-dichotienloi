import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSessionStore, type Schemas } from '@/api';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Icon } from '@/components/Icon';
import { SubHeader } from '@/components/SubHeader';
import { describeActivity, formatActivityDate, GROUP_MSG, groupErrorMessage, leaveGroup, removeMember, transferLeader, classifyGroupError } from '@/features/groups/groups';
import { useFamilySpace, useInviteState, useSpaceDetail } from '@/features/groups/queries';
import { useSpaceStore } from '@/state/space';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Member = Schemas['Member'];
type Pending = { kind: 'remove' | 'transfer'; member: Member } | { kind: 'leave' } | { kind: 'mustTransfer' } | null;

export default function GroupScreen() {
  const queryClient = useQueryClient();
  const userId = useSessionStore((s) => s.session?.userId);
  const { family, isLoading: loadingSpaces } = useFamilySpace();
  const detail = useSpaceDetail(family?.id);
  const [menu, setMenu] = useState<Member | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const showToast = useToastStore((s) => s.show);

  const members = detail.data?.members ?? [];
  const isLeader = family?.role === 'leader';
  const maxMembers = useInviteState(family?.id, isLeader).data?.maxMembers;
  const others = members.filter((m) => m.userId !== userId).length;

  async function refresh() {
    await Promise.all([queryClient.invalidateQueries({ queryKey: ['spaces'] }), queryClient.invalidateQueries({ queryKey: ['space', family?.id] }), queryClient.invalidateQueries({ queryKey: ['invite', family?.id] })]);
  }

  async function confirm() {
    if (!family || !pending || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (pending.kind === 'remove') await removeMember(family.id, pending.member.userId);
      else if (pending.kind === 'transfer') await transferLeader(family.id, pending.member.userId);
      else if (pending.kind === 'leave') await leaveGroup(family.id);
      const wasLeave = pending.kind === 'leave';
      setPending(null);
      await refresh();
      showToast(GROUP_MSG.saved);
      if (wasLeave) {
        const personal = queryClient.getQueryData<Schemas['SpaceBrief'][]>(['spaces'])?.find((s) => s.kind === 'personal');
        useSpaceStore.getState().setSpaceId(personal?.id ?? null);
        router.replace('/(app)/home');
      }
    } catch (e) {
      setPending(null);
      if (classifyGroupError(e) === 'leaderMustTransfer') setPending({ kind: 'mustTransfer' });
      else {
        setError(groupErrorMessage(e));
        if (classifyGroupError(e) === 'forbidden' || classifyGroupError(e) === 'conflict') void refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function startTransfer() {
    const candidates = members.filter((m) => m.userId !== userId);
    if (candidates.length === 1) setPending({ kind: 'transfer', member: candidates[0] });
    else {
      setPending(null);
      showToast('Chọn thành viên nhận quyền ở trình đơn ⋮ cạnh tên họ.');
    }
  }

  const name = family?.name ?? '';
  const dialog = (() => {
    if (!pending) return null;
    switch (pending.kind) {
      case 'remove':
        return { title: 'Xóa thành viên?', message: `Bạn có chắc chắn muốn xóa ${pending.member.fullName} khỏi ${name}? Các mặt hàng đang giao cho ${pending.member.fullName} sẽ trở về Cần mua.`, primary: 'Xóa khỏi nhóm', danger: true };
      case 'transfer':
        return { title: 'Chuyển quyền trưởng nhóm?', message: `Bạn có chắc chắn muốn chuyển quyền trưởng nhóm cho ${pending.member.fullName}? Bạn sẽ mất quyền phân công và quản lý thành viên; mã mời đang hiệu lực sẽ bị thu hồi.`, primary: 'Chuyển quyền', danger: false };
      case 'leave':
        return others === 0
          ? { title: 'Giải tán nhóm?', message: `Bạn có chắc chắn muốn rời ${name}? Bạn là thành viên duy nhất nên nhóm sẽ bị giải tán cùng toàn bộ dữ liệu chung.`, primary: 'Giải tán nhóm', danger: true }
          : { title: 'Rời nhóm?', message: `Bạn có chắc chắn muốn rời ${name}? Mặt hàng đang giao cho bạn sẽ trở về Cần mua.`, primary: 'Rời nhóm', danger: true };
      case 'mustTransfer':
        return { title: 'Chưa thể rời nhóm', message: GROUP_MSG.leaderMustTransfer, primary: 'Chuyển quyền', danger: false };
    }
  })();

  if (loadingSpaces || (family && detail.isLoading)) {
    return <View style={styles.screen}><SubHeader title="Gia đình" /><ActivityIndicator style={styles.loading} color={colors.green.primary} /></View>;
  }

  if (!family) {
    return (
      <View style={styles.screen}>
        <SubHeader title="Gia đình" />
        <View style={styles.empty}>
          <View style={styles.emptyIcon}><Icon name="home" size={32} color={colors.green.secondary} /></View>
          <Text style={styles.emptyTitle}>Bạn chưa thuộc nhóm gia đình nào</Text>
          <Text style={styles.emptyBody}>Tạo nhóm mới hoặc nhập mã mời từ trưởng nhóm để cùng đi chợ và quản lý tủ lạnh.</Text>
        </View>
        <BottomCtaBar>
          <Button label="Tham gia nhóm" onPress={() => router.push('/group-join')} />
          <Button label="Tạo nhóm" variant="secondary" onPress={() => router.push('/group-create')} />
        </BottomCtaBar>
      </View>
    );
  }

  const activities = (detail.data?.recentActivity ?? []).map((a) => ({ a, text: describeActivity(a) })).filter((x) => x.text).slice(0, 5);
  return (
    <View style={styles.screen}>
      <SubHeader title="Gia đình" />
      <ScrollView contentContainerStyle={styles.content}>
        {error ? <Banner message={error} /> : null}
        {detail.isError ? <Banner message={GROUP_MSG.offline} /> : null}
        <View style={styles.groupRow}>
          <View style={styles.groupAvatar}><Text style={styles.groupInitial}>{name.charAt(0).toUpperCase()}</Text></View>
          <View style={styles.groupText}>
            <Text style={styles.groupName}>{name}</Text>
            <Text style={styles.count}>{maxMembers ? `${members.length}/${maxMembers}` : members.length} thành viên</Text>
          </View>
        </View>
        <Text style={styles.section}>Thành viên</Text>
        {members.map((m) => (
          <View key={m.userId} style={styles.member}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{m.fullName.charAt(0).toUpperCase()}</Text></View>
            <Text style={styles.memberName} numberOfLines={1}>{m.userId === userId ? `${m.fullName} (bạn)` : m.fullName}</Text>
            <View style={[styles.chip, m.role === 'leader' ? styles.chipLeader : styles.chipMember]}>
              <Text style={[styles.chipText, m.role === 'leader' ? styles.chipLeaderText : styles.chipMemberText]}>{m.role === 'leader' ? 'Trưởng nhóm' : 'Thành viên'}</Text>
            </View>
            {isLeader && m.userId !== userId ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Trình đơn ${m.fullName}`} style={styles.more} onPress={() => setMenu(m)}>
                <Text style={styles.moreText}>⋮</Text>
              </Pressable>
            ) : isLeader && m.userId !== userId ? <View style={styles.more} /> : null}
          </View>
        ))}
        {activities.length ? <Text style={styles.section}>Hoạt động gần đây</Text> : null}
        {activities.map(({ a, text }) => (
          <View key={a.seq} style={styles.activity}>
            <Text style={styles.activityText}>{text}</Text>
            <Text style={styles.activityDate}>{formatActivityDate(a.createdAt)}</Text>
          </View>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Rời nhóm" style={styles.leave} onPress={() => setPending(isLeader && others > 0 ? { kind: 'mustTransfer' } : { kind: 'leave' })}>
          <Text style={styles.leaveText}>Rời nhóm</Text>
        </Pressable>
      </ScrollView>
      {isLeader ? <BottomCtaBar><Button label="Mời thành viên" onPress={() => router.push('/group-invite')} /></BottomCtaBar> : null}

      <MemberSheet member={menu} onClose={() => setMenu(null)} onTransfer={(m) => { setMenu(null); setPending({ kind: 'transfer', member: m }); }} onRemove={(m) => { setMenu(null); setPending({ kind: 'remove', member: m }); }} />
      {dialog ? (
        <Dialog
          visible
          tone={dialog.danger ? 'danger' : 'default'}
          title={dialog.title}
          message={dialog.message}
          primaryLabel={dialog.primary}
          primaryLoading={busy}
          onPrimary={() => (pending?.kind === 'mustTransfer' ? startTransfer() : void confirm())}
          secondaryLabel="Hủy"
          onSecondary={() => setPending(null)}
        />
      ) : null}
    </View>
  );
}

function MemberSheet({ member, onClose, onTransfer, onRemove }: { member: Member | null; onClose: () => void; onTransfer: (m: Member) => void; onRemove: (m: Member) => void }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal transparent visible={!!member} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} />
      {member ? (
        <View style={[styles.sheet, { paddingBottom: bottom + 8 }]}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitles}>
              <Text style={styles.sheetName}>{member.fullName}</Text>
              <Text style={styles.sheetSub}>Thành viên</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.more} onPress={onClose}><Icon name="clear" size={22} color={colors.gray.g04} /></Pressable>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Chuyển quyền trưởng nhóm" style={styles.option} onPress={() => onTransfer(member)}>
            <Text style={styles.optionTitle}>Chuyển quyền trưởng nhóm</Text>
            <Text style={styles.optionSub}>Bạn sẽ trở thành thành viên</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Xóa khỏi nhóm" style={styles.option} onPress={() => onRemove(member)}>
            <Text style={styles.optionTitle}>Xóa khỏi nhóm</Text>
            <Text style={styles.optionSub}>Các mặt hàng đang giao cho {member.fullName} sẽ về Cần mua</Text>
          </Pressable>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  loading: { marginTop: 40 },
  content: { gap: 12, padding: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.light },
  emptyTitle: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, textAlign: 'center', color: colors.black },
  emptyBody: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, textAlign: 'center', color: colors.gray.g04 },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  groupAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.primary },
  groupInitial: { fontFamily: font.semibold, fontSize: 24, color: colors.white },
  groupText: { flex: 1, gap: 2 },
  groupName: { fontFamily: font.bold, fontSize: 20, lineHeight: 26, color: colors.black },
  count: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  section: { marginTop: 4, fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  member: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.primary },
  avatarText: { fontFamily: font.semibold, fontSize: 15, color: colors.white },
  memberName: { flex: 1, fontFamily: font.medium, fontSize: 16, color: colors.black },
  chip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 100 },
  chipLeader: { backgroundColor: colors.green.light },
  chipMember: { backgroundColor: colors.gray.g02 },
  chipText: { fontFamily: font.semibold, fontSize: 12, lineHeight: 16 },
  chipLeaderText: { color: colors.green.dark },
  chipMemberText: { color: colors.gray.g04 },
  more: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontSize: 22, color: colors.black },
  activity: { gap: 2 },
  activityText: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.black },
  activityDate: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  leave: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 24 },
  leaveText: { fontFamily: font.semibold, fontSize: 14, color: colors.red.dark },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, paddingTop: 16 },
  sheetTitles: { flex: 1, gap: 2 },
  sheetName: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  sheetSub: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
  option: { gap: 2, marginHorizontal: 16, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  optionTitle: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  optionSub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
