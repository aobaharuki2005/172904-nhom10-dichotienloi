import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Dialog } from '@/components/Dialog';
import { LOGOUT_MSG, logout } from '@/features/auth/logout';
import { AccountSheet } from '@/features/home/AccountSheet';
import { useProfile } from '@/features/home/queries';
import { contentFrame, contentLayout, useContentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** Đầu trang Quản trị (UC23 · 01): phụ đề, tiêu đề lớn và avatar mở menu tài khoản (không có Thống kê vì quản trị viên không có không gian). */
export function AdminHeader() {
  const { expanded } = useContentLayout();
  const { top } = useSafeAreaInsets();
  const profile = useProfile();
  const [account, setAccount] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  return (
    <>
      <View style={[styles.root, contentFrame.base, expanded && contentFrame.expanded, { paddingTop: top + 8 }]}>
        <View style={styles.titleBox}>
          <Text style={styles.subtitle}>Khu vực quản trị</Text>
          <Text accessibilityRole="header" style={styles.title}>Quản trị</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Tài khoản" style={styles.account} onPress={() => setAccount(true)}>
          <Avatar objectId={profile.data?.avatarObjectId} name={profile.data?.fullName} size={36} />
        </Pressable>
      </View>
      <AccountSheet
        visible={account}
        onClose={() => setAccount(false)}
        name={profile.data?.fullName ?? ''}
        subtitle="Quản trị viên"
        onProfile={() => {
          setAccount(false);
          router.push('/profile');
        }}
        onSettings={() => {
          setAccount(false);
          router.push('/settings');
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
  root: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 8, backgroundColor: colors.white },
  account: { width: contentLayout.touchTarget, height: contentLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  titleBox: { flex: 1, gap: 2 },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 16, color: colors.gray.g04 },
  title: { fontFamily: font.bold, fontSize: 30, lineHeight: 38, color: colors.black },
});
