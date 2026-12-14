import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useSessionStore } from '@/api';
import { Button } from '@/components/Button';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

export default function NotFoundScreen() {
  const signedIn = useSessionStore((state) => !!state.session);
  const admin = useSessionStore((state) => state.role === 'admin');
  const label = signedIn ? (admin ? 'Về Quản trị' : 'Về Trang chủ') : 'Về màn chào';

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Không mở được trang này</Text>
        <Text style={styles.message}>Liên kết có thể đã thay đổi hoặc tài khoản hiện tại không có quyền truy cập.</Text>
        <Button label={label} onPress={() => router.replace(signedIn ? (admin ? '/admin' : '/home') : '/')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.white },
  content: { alignSelf: 'center', width: '100%', maxWidth: 400, gap: 16 },
  title: { fontFamily: font.semibold, fontSize: 24, lineHeight: 30, color: colors.black },
  message: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: colors.gray.g04 },
});
