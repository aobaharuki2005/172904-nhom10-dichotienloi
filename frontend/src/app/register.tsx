import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput } from 'react-native';

import { AccountPolicyLinks } from '@/components/AccountPolicyLinks';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { SubHeader } from '@/components/SubHeader';
import { TextButton } from '@/components/TextButton';
import {
  REGISTER_MSG,
  registerAccount,
  validateRegisterForm,
  type RegisterErrors,
  type RegisterFailure,
  type RegisterForm,
} from '@/features/auth/register';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';

const EMPTY: RegisterForm = { fullName: '', email: '', password: '', confirm: '' };

/** UC01 · 01 Tạo tài khoản: kiểm tra BR01 phía máy khách, gửi đăng ký và xử lý MSG03, MSG30, MSG33. */
export default function Register() {
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [form, setForm] = useState<RegisterForm>(EMPTY);
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canSubmit =
    form.fullName.trim() !== '' &&
    form.email.trim() !== '' &&
    form.password.trim() !== '' &&
    form.confirm.trim() !== '' &&
    accepted;
  const emailTaken = errors.email === REGISTER_MSG.emailInUse;

  function update(field: keyof RegisterForm, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function submit() {
    if (!canSubmit || loading) return;
    const found = validateRegisterForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    setBanner(null);
    try {
      await registerAccount(form);
      router.push({ pathname: '/verify', params: { email: form.email.trim().toLowerCase() } });
    } catch (e) {
      const f = e as RegisterFailure;
      switch (f.kind) {
        case 'emailInUse':
          setErrors({ email: REGISTER_MSG.emailInUse });
          break;
        case 'rateLimited':
          setBanner(REGISTER_MSG.wait(f.wait));
          break;
        case 'offline':
          setBanner(REGISTER_MSG.offline);
          break;
        case 'unknown':
          setBanner(f.message);
          break;
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <SubHeader title="Tạo tài khoản" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, contentFrame.form]}>
        {banner ? <Banner message={banner} /> : null}
        <Field
          label="Họ và tên *"
          value={form.fullName}
          onChangeText={(t) => update('fullName', t)}
          error={errors.fullName}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
          editable={!loading}
        />
        <Field
          ref={emailRef}
          label="Email *"
          value={form.email}
          onChangeText={(t) => update('email', t)}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          editable={!loading}
        />
        {emailTaken ? <TextButton label="Đăng nhập bằng email này" onPress={() => router.push({ pathname: '/login', params: { email: form.email.trim().toLowerCase() } })} /> : null}
        <Field
          ref={passwordRef}
          label="Mật khẩu *"
          value={form.password}
          onChangeText={(t) => update('password', t)}
          error={errors.password}
          hint="8–32 ký tự, có chữ hoa, chữ thường và chữ số"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
          editable={!loading}
        />
        <Field
          ref={confirmRef}
          label="Xác nhận mật khẩu *"
          value={form.confirm}
          onChangeText={(t) => update('confirm', t)}
          error={errors.confirm}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          editable={!loading}
        />
        <Checkbox
          checked={accepted}
          onChange={setAccepted}
          label="Tôi đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư."
          disabled={loading}
        />
        <AccountPolicyLinks />
      </ScrollView>
      <BottomCtaBar>
        <Button label="Tạo tài khoản" loading={loading} disabled={!canSubmit} onPress={() => void submit()} />
      </BottomCtaBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, padding: 16 },
});
