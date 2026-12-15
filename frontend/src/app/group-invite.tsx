import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { SubHeader } from '@/components/SubHeader';
import { createInvite, formatExpiry, formatInviteCode, formatRemaining, GROUP_MSG, groupErrorMessage, revokeInvite } from '@/features/groups/groups';
import { useFamilySpace, useInviteState } from '@/features/groups/queries';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Confirm = 'create' | 'revoke' | null;

/** UC06 · A Mời thành viên: mã còn hiệu lực, QR, chia sẻ, tạo mã mới, thu hồi (BR06). */
export default function GroupInvite() {
  const queryClient = useQueryClient();
  const { family } = useFamilySpace();
  const isLeader = family?.role === 'leader';
  const invite = useInviteState(family?.id, isLeader);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const show = useToastStore((s) => s.show);

  const state = invite.data;
  const active = state?.status === 'active' && state.code;
  const remaining = active && state.expiresAt ? formatRemaining(state.expiresAt) : null;

  async function run() {
    if (!family || !confirm || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (confirm === 'create') await createInvite(family.id);
      else await revokeInvite(family.id);
      await queryClient.invalidateQueries({ queryKey: ['invite', family.id] });
      show(GROUP_MSG.saved);
      setConfirm(null);
    } catch (e) {
      setConfirm(null);
      setError(groupErrorMessage(e, { maxMembers: state?.maxMembers }));
      if (e instanceof Error && /quyền/.test(e.message)) void queryClient.invalidateQueries({ queryKey: ['spaces'] });
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!state?.code) return;
    try {
      await Share.share({ message: `Tham gia ${family?.name ?? 'nhóm'} trên Đi chợ tiện lợi bằng mã ${formatInviteCode(state.code)}${state.link ? `\n${state.link}` : ''}` });
    } catch {
      // Người dùng đóng bảng chia sẻ.
    }
  }

  const noPermission = family && !isLeader;
  return (
    <View style={styles.screen}>
      <SubHeader title="Mời thành viên" />
      <ScrollView contentContainerStyle={styles.content}>
        {noPermission ? <Banner message={GROUP_MSG.noPermission} /> : null}
        {error ? <Banner message={error} /> : null}
        {invite.isLoading ? <ActivityIndicator color={colors.green.primary} /> : null}
        {invite.isError ? <Banner message={groupErrorMessage(invite.error)} /> : null}
        {state ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Mã mời</Text>
            {active ? (
              <>
                <Text accessibilityLabel={`Mã mời ${formatInviteCode(state.code!)}`} style={styles.code}>{formatInviteCode(state.code!)}</Text>
                <View style={styles.qr}><QRCode value={state.link ?? state.code!} size={176} /></View>
                <View style={styles.statusRow}>
                  <View style={styles.chip}><Text style={styles.chipText}>Còn hiệu lực</Text></View>
                  {remaining ? <Text style={styles.remaining}>{remaining}</Text> : null}
                </View>
                {state.expiresAt ? <Text style={styles.expiry}>{formatExpiry(state.expiresAt)}</Text> : null}
              </>
            ) : (
              <>
                <Text style={styles.none}>{state.status === 'expired' ? 'Mã mời đã hết hạn' : 'Không còn mã hiệu lực'}</Text>
                <Text style={styles.expiry}>Tạo mã mới để mời thành viên.</Text>
              </>
            )}
          </View>
        ) : null}
        {active ? <Text style={styles.hint}>Người nhận nhập mã hoặc quét QR trong "Tham gia nhóm".</Text> : null}
        {state && isLeader ? (
          <View style={styles.actions}>
            {active ? (
              <Button label="Chia sẻ" icon="share" onPress={() => void share()} />
            ) : null}
            <View style={styles.row}>
              <View style={styles.flex}><Button label="Tạo mã mới" variant="secondary" style={styles.secondaryFill} onPress={() => (active ? setConfirm('create') : void createNow())} /></View>
              {active ? <View style={styles.flex}><Button label="Thu hồi" variant="danger" onPress={() => setConfirm('revoke')} /></View> : null}
            </View>
          </View>
        ) : null}
      </ScrollView>
      <Dialog
        visible={!!confirm}
        tone={confirm === 'revoke' ? 'danger' : 'default'}
        title={confirm === 'revoke' ? 'Thu hồi mã mời?' : 'Tạo mã mới?'}
        message={
          confirm === 'revoke'
            ? `Bạn có chắc chắn muốn thu hồi mã mời ${formatInviteCode(state?.code ?? '')}? Người nhập mã này sau đó sẽ không tham gia được nhóm.`
            : `Bạn có chắc chắn muốn tạo mới mã mời? Mã ${formatInviteCode(state?.code ?? '')} sẽ bị vô hiệu ngay; người chưa tham gia cần mã mới.`
        }
        primaryLabel={confirm === 'revoke' ? 'Thu hồi' : 'Tạo mã mới'}
        primaryLoading={busy}
        onPrimary={() => void run()}
        secondaryLabel="Hủy"
        onSecondary={() => setConfirm(null)}
      />
    </View>
  );

  async function createNow() {
    if (!family) return;
    setBusy(true);
    setError(null);
    try {
      await createInvite(family.id);
      await queryClient.invalidateQueries({ queryKey: ['invite', family.id] });
    } catch (e) {
      setError(groupErrorMessage(e, { maxMembers: state?.maxMembers }));
    } finally {
      setBusy(false);
    }
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { gap: 16, padding: 16 },
  card: { alignItems: 'center', gap: 12, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  cardLabel: { fontFamily: font.medium, fontSize: 14, color: colors.gray.g04 },
  code: { fontFamily: font.bold, fontSize: 32, letterSpacing: 3, color: colors.black },
  qr: { padding: 8, backgroundColor: colors.white },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 100, backgroundColor: colors.green.light },
  chipText: { fontFamily: font.semibold, fontSize: 12, color: colors.green.dark },
  remaining: { fontFamily: font.medium, fontSize: 14, color: colors.black },
  expiry: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
  none: { fontFamily: font.semibold, fontSize: 18, color: colors.black },
  hint: { textAlign: 'center', fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  actions: { gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  secondaryFill: { backgroundColor: colors.gray.g01 },
});
