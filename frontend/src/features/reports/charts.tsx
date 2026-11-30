import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline } from 'react-native-svg';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

export interface BarDatum {
  label: string;
  value: number;
  /** Nhãn trên đầu cột. */
  valueLabel: string;
}

const CHART_H = 110;
const MAX_LABELLED = 8;

/** Biểu đồ cột (Figma "Biểu đồ · … theo tuần"): cột xanh, kỳ trống là vạch xám kèm "–"; nhiều hơn 8 cột thì bỏ nhãn số để khỏi chồng chữ. */
export function BarChart({ data }: { data: BarDatum[] }) {
  const max = Math.max(...data.map((d) => d.value), 0);
  const dense = data.length > MAX_LABELLED;
  const barH = CHART_H - 18;
  return (
    <View>
      <View style={styles.plot} accessibilityRole="image" accessibilityLabel={`Biểu đồ cột: ${data.map((d) => `${d.label} ${d.valueLabel}`).join(', ')}`}>
        {data.map((d, i) => {
          const empty = !(d.value > 0);
          return (
            <View key={`${d.label}-${i}`} style={styles.col}>
              {!dense ? <Text style={[styles.value, empty && styles.valueEmpty]}>{empty ? '–' : d.valueLabel}</Text> : null}
              <View style={[styles.bar, { width: dense ? '70%' : 28, height: empty || max === 0 ? 2 : Math.max(2, (d.value / max) * barH), backgroundColor: empty ? colors.gray.g02 : colors.green.primary }]} />
            </View>
          );
        })}
      </View>
      <View style={styles.axis}>
        {data.map((d, i) => (
          <Text key={`${d.label}-${i}`} style={styles.axisLabel} numberOfLines={1}>{dense && i % Math.ceil(data.length / 6) !== 0 ? '' : d.label}</Text>
        ))}
      </View>
    </View>
  );
}

export interface LinePoint {
  label: string;
  value: number;
}

const LINE_W = 313;
const LINE_H = 128;
const PLOT_LEFT = 34;
const PLOT_TOP = 6;
const PLOT_BOTTOM = 18;

/** Đường xu hướng (Figma "Lượng tiêu thụ theo ngày"): lưới ở 0, giữa và trần trục y, điểm tròn viền xanh, nhãn đỉnh cao nhất. */
export function LineChart({ points, max, unit, width = LINE_W }: { points: LinePoint[]; max: number; unit: string; width?: number }) {
  const plotW = width - PLOT_LEFT - 12;
  const plotH = LINE_H - PLOT_TOP - PLOT_BOTTOM;
  const x = (i: number) => PLOT_LEFT + 6 + (points.length <= 1 ? plotW / 2 : (i / (points.length - 1)) * (plotW - 12));
  const y = (v: number) => PLOT_TOP + plotH - (max > 0 ? (v / max) * plotH : 0);
  const peak = points.reduce((best, p, i) => (p.value > points[best].value ? i : best), 0);
  const step = Math.ceil(points.length / 8);
  const fmt = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
  return (
    <View style={{ width, height: LINE_H }} accessibilityRole="image" accessibilityLabel={`Đường xu hướng: ${points.map((p) => `${p.label} ${fmt(p.value)} ${unit}`).join(', ')}`}>
      <Svg width={width} height={LINE_H}>
        {[0, 0.5, 1].map((f) => (
          <Line key={f} x1={PLOT_LEFT} x2={width} y1={y(max * f)} y2={y(max * f)} stroke={f === 0 ? colors.gray.g03 : colors.gray.g02} strokeWidth={1} />
        ))}
        {points.length > 1 ? <Polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} fill="none" stroke={colors.green.primary} strokeWidth={2} strokeLinejoin="round" /> : null}
        <G>
          {points.map((p, i) => (points.length > 14 && !(p.value > 0) ? null : (
            <Circle key={i} cx={x(i)} cy={y(p.value)} r={4} fill={colors.white} stroke={colors.green.primary} strokeWidth={2} />
          )))}
        </G>
      </Svg>
      {[0, 0.5, 1].map((f) => (
        <Text key={f} style={[styles.yLabel, { top: y(max * f) - 6 }]}>{`${fmt(max * f)} ${unit}`}</Text>
      ))}
      {points.map((p, i) => (i % step === 0 ? <Text key={i} style={[styles.xLabel, { left: x(i) - 12 }]}>{p.label}</Text> : null))}
      {points[peak] && points[peak].value > 0 ? <Text style={[styles.peak, { left: Math.min(Math.max(x(peak) - 20, PLOT_LEFT), width - 56), top: Math.max(y(points[peak].value) - 22, 0) }]}>{`${fmt(points[peak].value)} ${unit}`}</Text> : null}
    </View>
  );
}

export interface Slice {
  key: string;
  value: number;
  color: string;
}

/** Vòng cơ cấu (Figma "Vòng" 104×104): các cung theo tỷ trọng, lỗ giữa. */
export function Donut({ slices, size = 104 }: { slices: Slice[]; size?: number }) {
  const stroke = 22;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = slices.reduce((s, x) => s + x.value, 0);
  let offset = 0;
  return (
    <Svg width={size} height={size} accessibilityLabel="Biểu đồ vòng cơ cấu theo loại">
      <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
        {total > 0
          ? slices.map((s) => {
              const len = (s.value / total) * c;
              const el = <Circle key={s.key} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeDasharray={`${Math.max(len - (slices.length > 1 ? 2 : 0), 0)} ${c}`} strokeDashoffset={-offset} />;
              offset += len;
              return el;
            })
          : null}
      </G>
    </Svg>
  );
}

/** Thanh xếp chồng ngang (Figma "Thanh lý do"): mỗi phần rộng theo tỷ trọng, bo hai đầu. */
export function StackBar({ parts }: { parts: { key: string; value: number; color: string }[] }) {
  const visible = parts.filter((p) => p.value > 0);
  return (
    <View style={styles.stack}>
      {visible.length === 0 ? <View style={[styles.stackPart, { flex: 1, backgroundColor: colors.gray.g02 }]} /> : null}
      {visible.map((p, i) => {
        const weight = p.value;
        return <View key={p.key} style={[styles.stackPart, { flex: weight, backgroundColor: p.color, marginLeft: i === 0 ? 0 : 2 }]} />;
      })}
    </View>
  );
}

export function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legend}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { height: CHART_H, flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.gray.g03 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4, height: '100%' },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  value: { fontFamily: font.medium, fontSize: 11, lineHeight: 14, color: colors.black },
  valueEmpty: { color: colors.gray.g03 },
  axis: { flexDirection: 'row', gap: 8, marginTop: 4 },
  axisLabel: { flex: 1, textAlign: 'center', fontFamily: font.regular, fontSize: 10, lineHeight: 14, color: colors.gray.g04 },
  yLabel: { position: 'absolute', left: 0, fontFamily: font.regular, fontSize: 10, lineHeight: 12, color: colors.gray.g04 },
  xLabel: { position: 'absolute', top: LINE_H - 14, width: 24, textAlign: 'center', fontFamily: font.regular, fontSize: 10, lineHeight: 12, color: colors.gray.g04 },
  peak: { position: 'absolute', fontFamily: font.semibold, fontSize: 11, lineHeight: 14, color: colors.black },
  stack: { height: 12, flexDirection: 'row', borderRadius: 4, overflow: 'hidden' },
  stackPart: { height: 12 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 2 },
  legendText: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.black },
});
