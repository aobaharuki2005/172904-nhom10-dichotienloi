import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useSessionStore } from '@/api';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { OtpInput } from '@/components/OtpInput';
import { SubHeader } from '@/components/SubHeader';
import { TextButton } from '@/components/TextButton';
import {
  OTP_MAX_ATTEMPTS,
  REGISTER_MSG,
  formatCountdown,
  otpClock,
  resendOtp,
  verifyOtp,
  verifyResetOtp,
  type OtpFailure,
  type OtpPurpose,
} from '@/features/auth/register';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC01 · 02 Nhập mã xác thực (đăng ký hoặc khôi phục mật khẩu), gồm E02 và E03 (MSG04). */
export default function Verify() {
  const { email = '', purpose } = useLocalSearchParams<{ email?: string; purpose?: string }>();
  const otpPurpose: OtpPurpose = purpose === 'reset_password' ? 'reset_password' : 'register';
  const deviceId = useSessionStore((s) => s.deviceId);
  const [code, setCode] = useState('');
  const [sentAt, setSentAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [wrong, setWrong] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const { expiresIn, resendIn } = otpClock(sentAt, now);
  const expired = expiresIn === 0 || wrong >= OTP_MAX_ATTEMPTS;

  function describe(f: OtpFailure): string | null {
    if (f.kind === 'offline') return REGISTER_MSG.offline;
    if (f.kind === 'rateLimited') return REGISTER_MSG.wait(f.wait);
    if (f.kind === 'unknown') return f.message;
    return null;
  }

  async function submit(value: string) {
    if (busy || expired) return;
    setBusy(true);
    setNotice(null);
    try {
      if (otpPurpose === 'reset_password') {
        const resetToken = await verifyResetOtp(email, value);
        router.replace({ pathname: '/reset-password', params: { email, resetToken } });
      } else {
        await verifyOtp(email, value, deviceId, Platform.OS === 'ios' ? 'ios' : 'android');
        // Phiên mới bật vùng đăng nhập; layout gốc chuyển sang Trang chủ cá nhân.
      }
    } catch (e) {
      const f = e as OtpFailure;
      if (f.kind === 'invalid') {
        setInvalid(true);
        setWrong((n) => n + 1);
      } else {
        setNotice(describe(f));
      }
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (busy || (!expired && resendIn > 0)) return;
    setBusy(true);
    setNotice(null);
    try {
      await resendOtp(email, otpPurpose);
      setSentAt(Date.now());
      setNow(Date.now());
      setWrong(0);
      setInvalid(false);
      setCode('');
    } catch (e) {
      setNotice(describe(e as OtpFailure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <SubHeader title="Xác thực email" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        {expired ? <Banner message={REGISTER_MSG.otpInvalid} /> : null}
        {notice ? <Banner message={notice} /> : null}
        <Text style={styles.intro}>Nhập mã 6 chữ số đã gửi tới {email}. Mã tự gửi khi nhập đủ.</Text>
        <OtpInput
          value={code}
          onChange={(v) => {
            setCode(v);
            setInvalid(false);
          }}
          onComplete={(v) => void submit(v)}
          error={invalid && !expired}
          editable={!busy && !expired}
          autoFocus
        />
        {invalid && !expired ? <Text style={styles.error}>{REGISTER_MSG.otpInvalid}</Text> : null}
        {expired ? (
          <>
            <Text style={styles.expired}>{REGISTER_MSG.otpExpired}</Text>
            <Button label="Gửi lại mã" variant="secondary" loading={busy} onPress={() => void resend()} />
          </>
        ) : (
          <View style={styles.footer}>
            <Text style={styles.countdown}>Mã hết hạn sau {formatCountdown(expiresIn)}</Text>
            <TextButton
              label={resendIn > 0 ? `Gửi lại mã (sau ${resendIn} giây)` : 'Gửi lại mã'}
              disabled={resendIn > 0 || busy}
              style={resendIn > 0 ? styles.dim : undefined}
              onPress={() => void resend()}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, padding: 16 },
  intro: { fontFamily: font.regular, fontSize: 15, color: colors.gray.g04 },
  error: { fontFamily: font.regular, fontSize: 13, color: colors.red.dark },
  expired: { fontFamily: font.regular, fontSize: 14, color: colors.red.dark },
  footer: { gap: 8 },
  countdown: { fontFamily: font.regular, fontSize: 14, color: colors.black },
  dim: { opacity: 0.4 },
});
