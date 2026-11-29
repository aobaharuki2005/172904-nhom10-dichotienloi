import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { SubHeader } from '@/components/SubHeader';
import { PASSWORD_MSG, resetPassword, validateResetForm, type PasswordFailure, type ResetPasswordErrors } from '@/features/auth/password';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC03 · A2 Đặt mật khẩu mới. */
export default function ResetPassword() {
  const { email = '', resetToken = '' } = useLocalSearchParams<{ email?: string; resetToken?: string }>();
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<ResetPasswordErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canSubmit = newPassword !== '' && confirm !== '';

  async function submit() {
    if (!canSubmit || loading) return;
    const e = validateResetForm(newPassword, confirm);
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      await resetPassword(email, resetToken, newPassword);
      router.replace({ pathname: '/login', params: { notice: PASSWORD_MSG.saved } });
    } catch (err) {
      const f = err as PasswordFailure;
      switch (f.kind) {
        case 'offline':
          setNotice(PASSWORD_MSG.offline);
          break;
        case 'invalidToken':
        case 'invalidInput':
        case 'unknown':
          setNotice(f.message);
          break;
        case 'rateLimited':
          setNotice(PASSWORD_MSG.wait(f.wait));
          break;
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <SubHeader title="Đặt mật khẩu mới" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        {notice ? <Banner message={notice} /> : null}
        <Text style={styles.instruction}>
          Email đã được xác thực. Tạo mật khẩu mới cho {email}.
        </Text>
        <Field
          label="Mật khẩu mới *"
          hint="8–32 ký tự, có chữ hoa, chữ thường và chữ số"
          value={newPassword}
          onChangeText={(t) => {
            setNewPassword(t);
            setErrors((prev) => ({ ...prev, newPassword: undefined }));
            setNotice(null);
          }}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          returnKeyType="next"
          error={errors.newPassword}
          editable={!loading}
        />
        <Field
          label="Xác nhận mật khẩu mới *"
          value={confirm}
          onChangeText={(t) => {
            setConfirm(t);
            setErrors((prev) => ({ ...prev, confirm: undefined }));
            setNotice(null);
          }}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          error={errors.confirm}
          editable={!loading}
        />
      </ScrollView>
      <BottomCtaBar>
        <Button label="Đặt lại mật khẩu" loading={loading} disabled={!canSubmit} onPress={() => void submit()} />
      </BottomCtaBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, padding: 16 },
  instruction: { fontFamily: font.regular, fontSize: 15, color: colors.gray.g04 },
});
