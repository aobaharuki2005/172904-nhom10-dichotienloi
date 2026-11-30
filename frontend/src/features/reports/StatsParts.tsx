import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Pill } from '@/components/Pill';
import { formatDate } from '@/features/shared/format';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { parseCustomRange, rangeLabel, type DateRange, type Preset } from './reports';

/** Thẻ chỉ số (Figma "Metric Card"): nhãn, giá trị 17px và dòng thay đổi. */
export function MetricCard({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={2}>{value}</Text>
      {note ? <Text style={styles.metricNote}>{note}</Text> : null}
    </View>
  );
}

/** Thẻ biểu đồ (Figma "Biểu đồ · …"): khung viền Gray/02 bo 12, tiêu đề và phụ đề. */
export function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.cardTitle}>{title}</Text>
        {subtitle ? <Text style={styles.cardSub}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** Dòng xếp hạng (Figma "Report Row"). */
export function ReportRow({ name, value, valueMuted, note }: { name: string; value: string; valueMuted?: boolean; note?: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <Text style={styles.rowName}>{name}</Text>
        <Text style={[styles.rowValue, valueMuted && { color: colors.gray.g04 }]}>{value}</Text>
      </View>
      {note ? <Text style={styles.rowNote}>{note}</Text> : null}
    </View>
  );
}

/** Chip Tuần này / Tháng này / Tùy chọn và dòng khoảng ngày bên dưới. */
export function RangeBar({ preset, range, onPreset }: { preset: Preset; range: DateRange; onPreset: (p: Preset) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.pills}>
        <Pill label="Tuần này" selected={preset === 'week'} onPress={() => onPreset('week')} />
        <Pill label="Tháng này" selected={preset === 'month'} onPress={() => onPreset('month')} />
        <Pill label="Tùy chọn" selected={preset === 'custom'} onPress={() => onPreset('custom')} />
      </View>
      <Text style={styles.rangeText}>{rangeLabel(range.from, range.to)}</Text>
    </View>
  );
}

/** UC21 · B2: chọn khoảng tùy chọn bằng hai ô dd/MM/yyyy; ngoài 12 tháng hiện MSG25 dưới ô, ô Từ ngày viền lỗi. */
export function CustomRangeSheet({ visible, initial, onApply, onClose }: { visible: boolean; initial: DateRange; onApply: (r: DateRange) => void; onClose: () => void }) {
  const [from, setFrom] = useState(formatDate(initial.from));
  const [to, setTo] = useState(formatDate(initial.to));
  const [error, setError] = useState<string | null>(null);

  function apply() {
    const parsed = parseCustomRange(from, to);
    if ('error' in parsed) {
      setError(parsed.error);
      return;
    }
    setError(null);
    onApply(parsed.range);
  }

  return (
    <BottomSheet visible={visible} title="Khoảng thời gian tùy chọn" subtitle="Tối đa 12 tháng (BR21)" onClose={onClose}>
      <View style={styles.sheetBody}>
        <View style={styles.dates}>
          <View style={{ flex: 1 }}>
            <Field label="Từ ngày" value={from} onChangeText={(t) => { setFrom(t); setError(null); }} placeholder="dd/MM/yyyy" keyboardType="numbers-and-punctuation" trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />} invalid={!!error} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Đến ngày" value={to} onChangeText={(t) => { setTo(t); setError(null); }} placeholder="dd/MM/yyyy" keyboardType="numbers-and-punctuation" trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />} />
          </View>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button label="Áp dụng" onPress={apply} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  metric: { flex: 1, gap: 2, paddingHorizontal: 10, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  metricLabel: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  metricValue: { fontFamily: font.semibold, fontSize: 17, lineHeight: 24, color: colors.black },
  metricNote: { fontFamily: font.regular, fontSize: 11, lineHeight: 15, color: colors.gray.g04 },
  card: { gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.white },
  cardTitle: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.black },
  cardSub: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  row: { gap: 2, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowName: { flex: 1, fontFamily: font.semibold, fontSize: 15, lineHeight: 20, color: colors.black },
  rowValue: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.black },
  rowNote: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  pills: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  rangeText: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  sheetBody: { gap: 12, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4 },
  dates: { flexDirection: 'row', gap: 12 },
  error: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.red.dark },
});
