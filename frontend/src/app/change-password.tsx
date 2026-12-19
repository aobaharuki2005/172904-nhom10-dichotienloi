import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { SubHeader } from '@/components/SubHeader';
import {
  PASSWORD_MSG,
  changePassword,
  validateChangePasswordForm,
  type ChangePasswordErrors,
  type PasswordFailure,
} from '@/features/auth/password';
import { contentFrame } from '@/theme/contentLayout';

/** UC03 · B1 Đổi mật khẩu: cho phép đổi mật khẩu khi đang đăng nhập. */
export default function ChangePassword() {
  const newPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [errors, setErrors] = useState<ChangePasswordErrors>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const canSubmit = currentPassword !== '' && newPassword !== '' && confirm !== '' && !loading;

  async function submit() {
    if (!canSubmit) return;
    const validationErrors = validateChangePasswordForm(currentPassword, newPassword, confirm);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setErrorBanner(null);
      setSaved(false);
      return;
    }

    setLoading(true);
    setErrors({});
    setErrorBanner(null);
    setSaved(false);

    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirm('');
      setSaved(true);
    } catch (e) {
      const f = e as PasswordFailure;
      switch (f.kind) {
        case 'invalidInput':
          if (f.message.toLowerCase().includes('hiện tại')) {
            setErrors({ currentPassword: f.message });
          } else {
            setErrorBanner(f.message);
          }
          break;
        case 'offline':
          setErrorBanner(PASSWORD_MSG.offline);
          break;
        case 'rateLimited':
          setErrorBanner(PASSWORD_MSG.wait(f.wait));
          break;
        case 'invalidToken':
        case 'unknown':
        default:
          setErrorBanner(f.message);
          break;
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#FFFFFF' }} behavior="padding">
      <SubHeader title="Đổi mật khẩu" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[contentFrame.form, { gap: 16, padding: 16 }]}>
        {errorBanner ? <Banner message={errorBanner} /> : null}
        {saved ? <Banner message={PASSWORD_MSG.saved} tone="success" /> : null}

        <Field
          label="Mật khẩu hiện tại *"
          value={currentPassword}
          onChangeText={(text) => {
            setCurrentPassword(text);
            setErrors((prev) => ({ ...prev, currentPassword: undefined }));
            setErrorBanner(null);
            setSaved(false);
          }}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="password"
          returnKeyType="next"
          onSubmitEditing={() => newPasswordRef.current?.focus()}
          error={errors.currentPassword}
          editable={!loading}
        />

        <Field
          ref={newPasswordRef}
          label="Mật khẩu mới *"
          hint="8–32 ký tự, có chữ hoa, chữ thường và chữ số; khác mật khẩu hiện tại"
          value={newPassword}
          onChangeText={(text) => {
            setNewPassword(text);
            setErrors((prev) => ({ ...prev, newPassword: undefined }));
            setErrorBanner(null);
            setSaved(false);
          }}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
          error={errors.newPassword}
          editable={!loading}
        />

        <Field
          ref={confirmRef}
          label="Xác nhận mật khẩu mới *"
          value={confirm}
          onChangeText={(text) => {
            setConfirm(text);
            setErrors((prev) => ({ ...prev, confirm: undefined }));
            setErrorBanner(null);
            setSaved(false);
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
        <Button label="Đổi mật khẩu" onPress={() => void submit()} disabled={!canSubmit} />
      </BottomCtaBar>
    </KeyboardAvoidingView>
  );
}
