import { router } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { colors } from '@/theme/colors';
import { text } from '@/theme/typography';

/** UC02 · A1 Màn chào: lối vào chung của UC01 (Tạo tài khoản) và UC02 (Đăng nhập). */
export default function Welcome() {
  const { top } = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <View style={[styles.hero, { paddingTop: top }]}>
        <Image source={require('../../assets/images/logo.png')} style={styles.logo} accessibilityLabel="Logo" />
        <Text style={[text.title, styles.name]}>Đi chợ tiện lợi</Text>
        <Text style={[text.body, styles.tagline]}>
          Cùng gia đình đi chợ, giữ tủ lạnh gọn gàng và bớt lãng phí.
        </Text>
      </View>
      <BottomCtaBar>
        <Button label="Đăng nhập" onPress={() => router.push('/login')} />
        <Button label="Tạo tài khoản" variant="secondary" onPress={() => router.push('/register')} />
      </BottomCtaBar>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  logo: { width: 112, height: 112, borderRadius: 26 },
  name: { marginTop: 24, color: colors.black },
  tagline: { marginTop: 8, color: colors.gray.g04, textAlign: 'center' },
});
