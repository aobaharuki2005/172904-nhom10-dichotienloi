import { router } from 'expo-router';
import { useState } from 'react';

import { AppHeader } from '@/components/AppHeader';
import { Dialog } from '@/components/Dialog';
import { AccountSheet } from '@/features/home/AccountSheet';
import { LOGOUT_MSG, logout } from '@/features/auth/logout';
import { SpaceSheet } from '@/features/home/SpaceSheet';
import { useActiveSpace, useProfile, useUnreadCount } from '@/features/home/queries';

const ROLE_LABEL = { leader: 'Trưởng nhóm', member: 'Thành viên' } as const;

/** App Header gắn dữ liệu thật: không gian đang chọn, chấm chưa đọc, avatar mở menu tài khoản (UC02 · B). */
export function TabHeader({ title }: { title: string }) {
  const { space } = useActiveSpace();
  const profile = useProfile();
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

  return (
    <>
      <AppHeader
        title={title}
        spaceName={spaceName}
        initial={profile.data?.fullName?.trim().charAt(0).toUpperCase()}
        hasUnread={(unread.data ?? 0) > 0}
        onPressSpace={() => setSpaceSheet(true)}
        onPressBell={() => router.push('/inbox')}
        onPressAvatar={() => setAccount(true)}
      />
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
