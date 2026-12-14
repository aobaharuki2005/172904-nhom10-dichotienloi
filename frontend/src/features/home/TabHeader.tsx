import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/AppHeader';
import { Banner } from '@/components/Banner';
import { Dialog } from '@/components/Dialog';
import { AccountSheet } from '@/features/home/AccountSheet';
import { LOGOUT_MSG, logout } from '@/features/auth/logout';
import { SpaceSheet } from '@/features/home/SpaceSheet';
import { useActiveSpace, useProfile, useSpaces, useUnreadCount } from '@/features/home/queries';
import { loadErrorMessage } from '@/features/home/loadError';

const ROLE_LABEL = { leader: 'Trưởng nhóm', member: 'Thành viên' } as const;

/** App Header gắn dữ liệu thật: không gian đang chọn, chấm chưa đọc, avatar mở menu tài khoản (UC02 · B). */
export function TabHeader({ title }: { title?: string }) {
  const { space } = useActiveSpace();
  const profile = useProfile();
  const spaces = useSpaces();
  const unread = useUnreadCount();
  const [spaceSheet, setSpaceSheet] = useState(false);
  const [account, setAccount] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const spaceName = space ? (space.kind === 'personal' ? 'Cá nhân' : space.name) : undefined;
  const subtitle = space
    ? space.kind === 'personal'
      ? 'Cá nhân'
      : `${ROLE_LABEL[space.role]} · ${space.name}`
    : '';

  const loadError = (profile.isError && !profile.data ? profile.error : null) ?? (spaces.isError && !spaces.data ? spaces.error : null);

  return (
    <>
      <AppHeader
        title={title}
        spaceName={spaceName ?? (loadError ? '—' : undefined)}
        avatarName={profile.data?.fullName}
        avatarObjectId={profile.data?.avatarObjectId}
        hasUnread={(unread.data ?? 0) > 0}
        onPressSpace={() => setSpaceSheet(true)}
        onPressBell={() => router.push('/inbox')}
        onPressAvatar={() => setAccount(true)}
      />
      {loadError ? (
        <View style={styles.banner}>
          <Banner
            message={loadErrorMessage(loadError)}
            actionLabel="Thử lại"
            onAction={() => {
              void profile.refetch();
              void spaces.refetch();
              void unread.refetch();
            }}
          />
        </View>
      ) : null}
      <SpaceSheet visible={spaceSheet} onClose={() => setSpaceSheet(false)} />
      <AccountSheet
        visible={account}
        onClose={() => setAccount(false)}
        name={profile.data?.fullName ?? ''}
        subtitle={subtitle}
        onProfile={() => {
          setAccount(false);
          router.push('/profile');
        }}
        onSettings={() => {
          setAccount(false);
          router.push('/settings');
        }}
        onStats={() => {
          setAccount(false);
          router.push('/statistics');
        }}
        onChangePassword={() => {
          setAccount(false);
          router.push('/change-password');
        }}
        onLogout={() => {
          setAccount(false);
          setConfirmLogout(true);
        }}
      />
      <Dialog
        visible={confirmLogout}
        tone="danger"
        title={LOGOUT_MSG.title}
        message={LOGOUT_MSG.message}
        primaryLabel="Đăng xuất"
        primaryLoading={loggingOut}
        onPrimary={() => {
          setLoggingOut(true);
          void logout().finally(() => {
            setLoggingOut(false);
            setConfirmLogout(false);
          });
        }}
        secondaryLabel="Hủy"
        onSecondary={() => setConfirmLogout(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  banner: { paddingHorizontal: 16, paddingBottom: 8 },
});
