import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { SubHeader } from '@/components/SubHeader';
import { PASSWORD_MSG, validateForgotEmail, requestPasswordReset, type PasswordFailure } from '@/features/auth/password';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC03 · A1 Quên mật khẩu. */
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function describe(f: PasswordFailure): string | null {
    if (f.kind === 'offline') return PASSWORD_MSG.offline;
    if (f.kind === 'rateLimited') return PASSWORD_MSG.wait(f.wait);
    if (f.kind === 'unknown') return f.message;
    return null;
  }

  async function submit() {
    const err = validateForgotEmail(email);
    if (err) {
      setEmailError(err);
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      await requestPasswordReset(email);
      router.push({
        pathname: '/verify',
        params: { email: email.trim().toLowerCase(), purpose: 'reset_password' },
      });
    } catch (e) {
      const f = e as PasswordFailure;
      setNotice(describe(f));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <SubHeader title="Quên mật khẩu" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, contentFrame.form]}>
        {notice ? <Banner message={notice} /> : null}
        <Text style={styles.intro}>
          Nhập email đã đăng ký. Nếu email tồn tại, chúng tôi sẽ gửi mã 6 chữ số để đặt lại mật khẩu.
        </Text>
        <Field
          label="Email *"
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            setEmailError(null);
            setNotice(null);
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="done"
          error={emailError ?? undefined}
          editable={!loading}
        />
      </ScrollView>
      <BottomCtaBar>
        <Button
          label="Gửi mã"
          disabled={email.trim() === '' || loading}
          loading={loading}
          onPress={() => void submit()}
        />
      </BottomCtaBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, padding: 16 },
  intro: { fontFamily: font.regular, fontSize: 15, color: colors.gray.g04 },
});
