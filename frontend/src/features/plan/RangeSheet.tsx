import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { formatDate, todayVn } from '@/features/shared/format';
import { colors } from '@/theme/colors';

import { validateRange } from './shortage';

interface Props {
  visible: boolean;
  /** Khoảng mặc định (tuần hoặc ngày đang xem); từ ngày được kẹp về hôm nay. */
  initial: { from: string; to: string };
  onClose: () => void;
  onConfirm: (range: { from: string; to: string }) => void;
}

/** UC10 · A1 chọn khoảng ngày cần bù nguyên liệu (mặc định tuần đang xem). */
export function RangeSheet({ visible, initial, onClose, onConfirm }: Props) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [errors, setErrors] = useState<{ from?: string; to?: string }>({});

  useEffect(() => {
    if (!visible) return;
    const today = todayVn();
    const start = initial.from < today ? today : initial.from;
    setFrom(formatDate(start));
    setTo(formatDate(initial.to < start ? start : initial.to));
    setErrors({});
  }, [visible, initial.from, initial.to]);

  function submit() {
    const r = validateRange(from, to, todayVn());
    if (r.range) onConfirm(r.range);
    else setErrors({ from: r.from, to: r.to });
  }

  return (
    <BottomSheet visible={visible} title="Chọn khoảng ngày" subtitle="Nguyên liệu thiếu cho các bữa trong khoảng này" onClose={onClose}>
      <View style={styles.body}>
        <Field label="Từ ngày" value={from} onChangeText={(t) => { setFrom(t); setErrors({}); }} keyboardType="numbers-and-punctuation" error={errors.from} trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />} />
        <Field label="Đến ngày" value={to} onChangeText={(t) => { setTo(t); setErrors({}); }} keyboardType="numbers-and-punctuation" error={errors.to} trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />} />
        <Button label="Tiếp tục" onPress={submit} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({ body: { paddingHorizontal: 16, gap: 12 } });
