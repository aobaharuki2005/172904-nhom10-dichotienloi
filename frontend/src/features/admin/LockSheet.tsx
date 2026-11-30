import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';

import { lockConfirmMessage, validateLockReason } from './users';

interface Props {
  visible: boolean;
  fullName: string;
  email: string;
  loading: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

/** UC24 · 03 Khóa tài khoản (MSG19): ô lý do bắt buộc, "Khóa tài khoản" nền đỏ, "Hủy". */
export function LockSheet({ visible, fullName, email, loading, error, onClose, onConfirm }: Props) {
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();

  useEffect(() => {
    if (visible) {
      setReason('');
      setFieldError(undefined);
    }
  }, [visible]);

  return (
    <BottomSheet visible={visible} title={`Khóa tài khoản ${fullName}`} subtitle={lockConfirmMessage(email)} onClose={onClose}>
      <View style={styles.body}>
        {error ? <Banner message={error} /> : null}
        <Field
          label="Lý do khóa *"
          value={reason}
          onChangeText={(v) => {
            setReason(v);
            setFieldError(undefined);
          }}
          placeholder="Ví dụ: Vi phạm điều khoản sử dụng"
          hint="Lý do được ghi vào nhật ký quản trị"
          error={fieldError}
        />
        <Button
          label="Khóa tài khoản"
          variant="danger"
          loading={loading}
          onPress={() => {
            const err = validateLockReason(reason);
            if (err) setFieldError(err);
            else onConfirm(reason.trim());
          }}
        />
        <Button label="Hủy" variant="secondary" onPress={onClose} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12, paddingHorizontal: 16 },
});
