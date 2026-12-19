import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { SubHeader } from '@/components/SubHeader';
import { TextButton } from '@/components/TextButton';
import { MSG, login, type LoginFailure } from '@/features/auth/login';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

function bannerText(f: LoginFailure | null): string | null {
  if (!f) return null;
  switch (f.kind) {
    case 'invalid':
      return MSG.invalid;
    case 'locked':
      return MSG.locked(f.minutes);
    case 'offline':
      return MSG.offline;
    case 'disabled':
    case 'unknown':
      return f.message;
    default:
      return null;
  }
}

/** UC02 · A2 Đăng nhập, gồm các ngoại lệ E01 (MSG05), E02 (MSG06), E03b (MSG34) và mất kết nối (MSG33). */
export default function Login() {
  const { notice, email: prefillEmail } = useLocalSearchParams<{ notice?: string; email?: string }>();
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = useState(prefillEmail ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(Platform.OS !== 'web');
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<LoginFailure | null>(null);

  const locked = failure?.kind === 'locked';
  const canSubmit = email.trim() !== '' && password !== '' && !locked;

  async function submit() {
    if (!canSubmit || loading) return;
    setLoading(true);
    setFailure(null);
    try {
      await login(email, password, remember);
      // Phiên mới bật vùng đăng nhập; layout gốc tự chuyển sang thanh tab.
    } catch (e) {
      setFailure(e as LoginFailure);
    } finally {
      setLoading(false);
    }
  }

  const message = bannerText(failure);

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <SubHeader title="Đăng nhập" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, contentFrame.form]}>
        {message ? <Banner message={message} /> : notice ? <Banner message={notice} tone="success" /> : null}
        <Field
          label="Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            if (locked) setFailure(null);
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          editable={!loading}
        />
        <Field
          ref={passwordRef}
          label="Mật khẩu"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          editable={!loading}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              hitSlop={10}
              onPress={() => setShowPassword((v) => !v)}
            >
              <Icon name={showPassword ? 'eyeOff' : 'eye'} size={20} color={colors.gray.g04} />
            </Pressable>
          }
        />
        {Platform.OS !== 'web' ? <Checkbox checked={remember} onChange={setRemember} label="Ghi nhớ đăng nhập" disabled={loading} /> : null}
        <TextButton label="Quên mật khẩu?" onPress={() => router.push('/forgot-password')} />
        <View style={styles.signup}>
          <Text style={styles.signupText}>Chưa có tài khoản?</Text>
          <TextButton label="Tạo tài khoản" onPress={() => router.push('/register')} />
        </View>
      </ScrollView>
      <BottomCtaBar>
        <Button label="Đăng nhập" loading={loading} disabled={!canSubmit} onPress={() => void submit()} />
      </BottomCtaBar>
      <Dialog
        visible={failure?.kind === 'unverified'}
        title="Tài khoản chưa xác thực"
        message={MSG.unverified(email.trim().toLowerCase())}
        primaryLabel="Nhập mã xác thực"
        onPrimary={() => {
          setFailure(null);
          router.push({ pathname: '/verify', params: { email: email.trim().toLowerCase() } });
        }}
        secondaryLabel="Để sau"
        onSecondary={() => setFailure(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, padding: 16 },
  signup: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  signupText: { fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
});
