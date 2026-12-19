import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useSessionStore } from '@/api';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { StatusChip } from '@/components/StatusChip';
import { SubHeader } from '@/components/SubHeader';
import { patchAdminUser, type AdminUser, type AdminUserPatch } from '@/features/admin/admin';
import { LockSheet } from '@/features/admin/LockSheet';
import { useAdminUsers } from '@/features/admin/queries';
import { adminActionError, availableActions, lastLoginValue, roleConfirm, roleLabel, statusChip, userInitial } from '@/features/admin/users';
import { MSG10 } from '@/features/shared/messages';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** Dòng chữ giao diện (chưa gắn MSG): nhắc BR23 trên màn chi tiết. */
export const BR23_NOTE = 'Không hiển thị dữ liệu nhóm và không gian của người dùng (BR23).';

/** UC24 · 02 Chi tiết tài khoản: thông tin, vai trò, đăng nhập gần nhất; khóa (UC24 · 03), mở khóa, cấp/thu hồi quyền quản trị. */
export default function AdminUserDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const users = useAdminUsers('');
  const qc = useQueryClient();
  const selfId = useSessionStore((s) => s.session?.userId);
  const show = useToastStore((s) => s.show);
  const user = users.data?.find((u) => u.id === id);

  const [lockOpen, setLockOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = async (u: AdminUser, patch: AdminUserPatch, onDone: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await patchAdminUser(u.id, patch, u.version);
      await qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      onDone();
      show(MSG10);
    } catch (e) {
      setError(adminActionError(e));
      setRoleOpen(false);
      if (e && typeof e === 'object' && 'status' in e && (e as { status: number }).status === 409) {
        void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      }
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.root}>
        <SubHeader title="Chi tiết tài khoản" />
        <View style={styles.center}>{users.isLoading ? <ActivityIndicator color={colors.green.primary} /> : <Text style={styles.note}>Không tìm thấy tài khoản.</Text>}</View>
      </View>
    );
  }

  const chip = statusChip(user.status);
  const actions = availableActions(user, selfId);
  const role = roleConfirm(user);

  return (
    <View style={styles.root}>
      <SubHeader title="Chi tiết tài khoản" subtitle={user.fullName} />
      <ScrollView contentContainerStyle={[styles.body, contentFrame.form]}>
        <View style={styles.head}>
          <View style={styles.avatar}>
            <Text style={styles.initial}>{userInitial(user)}</Text>
          </View>
          <View style={styles.headText}>
            <Text numberOfLines={1} style={styles.name}>{user.fullName}</Text>
            <Text numberOfLines={1} style={styles.email}>{user.email}</Text>
          </View>
          <StatusChip label={chip.label} tone={chip.tone} />
        </View>
        <InfoRow label="Vai trò hệ thống" value={roleLabel(user.systemRole)} />
        <InfoRow label="Đăng nhập gần nhất" value={lastLoginValue(user.lastLoginAt)} />
        {user.status === 'disabled' && user.lockReason ? <InfoRow label="Lý do khóa" value={user.lockReason} /> : null}
        <Banner tone="info" message={BR23_NOTE} />
        {error && !lockOpen ? <Banner message={error} /> : null}
      </ScrollView>
      {actions.length > 0 ? (
        <BottomCtaBar>
          {actions.includes('lock') ? <Button label="Khóa tài khoản" variant="danger" onPress={() => { setError(null); setLockOpen(true); }} /> : null}
          {actions.includes('unlock') ? (
            <Button label="Mở khóa" loading={busy} onPress={() => void apply(user, { status: 'active' }, () => undefined)} />
          ) : null}
          {actions.includes('grant') || actions.includes('revoke') ? (
            <Button
              label={user.systemRole === 'admin' ? 'Thu hồi quyền quản trị' : 'Cấp quyền quản trị'}
              variant="secondary"
              onPress={() => { setError(null); setRoleOpen(true); }}
            />
          ) : null}
        </BottomCtaBar>
      ) : null}
      <LockSheet
        visible={lockOpen}
        fullName={user.fullName}
        email={user.email}
        loading={busy}
        error={error}
        onClose={() => setLockOpen(false)}
        onConfirm={(reason) => void apply(user, { status: 'disabled', lockReason: reason }, () => setLockOpen(false))}
      />
      <Dialog
        visible={roleOpen}
        tone="danger"
        title={role.title}
        message={role.message}
        primaryLabel={role.action}
        primaryLoading={busy}
        onPrimary={() => void apply(user, { systemRole: user.systemRole === 'admin' ? 'user' : 'admin' }, () => setRoleOpen(false))}
        secondaryLabel="Hủy"
        onSecondary={() => setRoleOpen(false)}
      />
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 14, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  note: { fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.primary },
  initial: { fontFamily: font.semibold, fontSize: 25, color: colors.white },
  headText: { flex: 1, gap: 2 },
  name: { fontFamily: font.semibold, fontSize: 20, color: colors.black },
  email: { fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  infoLabel: { fontFamily: font.regular, fontSize: 15, color: colors.gray.g04 },
  infoValue: { flexShrink: 1, textAlign: 'right', fontFamily: font.medium, fontSize: 15, color: colors.black },
});
