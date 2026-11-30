import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Icon } from '@/components/Icon';
import { Pill } from '@/components/Pill';
import { formatVnd } from '@/features/shared/format';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { BarChart, Donut, LegendDot, LineChart, StackBar } from './charts';
import { ChartCard, MetricCard, ReportRow } from './StatsParts';
import {
  categoryShares, costChangeText, countChangeText, fillSeries, formatBaseQuantity, niceMax, percentText, previousLabel, quantitiesText, reasonCounts, REPORT_MSG, rangeLabel, thousands, wasteRateCaption, wasteRowValue,
  type DateRange, type GroupBy, type Preset, type Report, type Share,
} from './reports';

const GROUP_NAME: Record<GroupBy, string> = { day: 'ngày', week: 'tuần', month: 'tháng' };
const WASTE_COLORS = { 'Hết hạn': colors.chart.series1, 'Hỏng': colors.chart.series2, 'Khác': colors.chart.series3 } as const;
/** Màu loại thực phẩm theo hi-fi: Rau củ = Series 2, loại khác = Series 1. */
const categoryColor = (name: string) => (name === 'Rau củ' ? colors.chart.series2 : colors.chart.series1);

interface ViewProps {
  report: Report;
  range: DateRange;
  preset: Preset;
}

function EmptyNotice({ text }: { text: string }) {
  return (
    <View style={styles.empty}>
      <Icon name="info" size={20} color={colors.gray.g04} />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

function ShareCard({ title, subtitle, shares }: { title: string; subtitle: string; shares: Share[] }) {
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <View style={styles.donutRow}>
        <Donut slices={shares.map((s) => ({ key: s.key, value: s.value, color: categoryColor(s.name) }))} />
        <View style={{ gap: 8, flex: 1 }}>
          {shares.map((s) => (
            <LegendDot key={s.key} color={categoryColor(s.name)} label={`${s.name} · ${s.percent}%`} />
          ))}
        </View>
      </View>
    </ChartCard>
  );
}

/** UC21 · A2 tab Mua sắm (tối giản): tổng chi tiêu, mặt hàng mua nhiều nhất, chi tiêu theo kỳ, cơ cấu theo loại; không có nút Xuất. */
export function SpendingView({ report, range, groupBy, onGroupBy }: ViewProps & { groupBy: GroupBy; onGroupBy: (g: GroupBy) => void }) {
  const [all, setAll] = useState(false);
  if (report.empty) return <EmptyNotice text={REPORT_MSG.empty} />;
  const buckets = fillSeries(report.series, groupBy, range);
  const top = report.topFoods[0];
  const shares = categoryShares(report.categories, 'spending');
  const foods = all ? report.topFoods : report.topFoods.slice(0, 5);
  return (
    <>
      <View style={styles.groupRow}>
        <Text style={styles.groupLabel}>Nhóm theo:</Text>
        <Pill label="Ngày" selected={groupBy === 'day'} onPress={() => onGroupBy('day')} />
        <Pill label="Tuần" selected={groupBy === 'week'} onPress={() => onGroupBy('week')} />
        <Pill label="Tháng" selected={groupBy === 'month'} onPress={() => onGroupBy('month')} />
      </View>
      <View style={styles.metrics}>
        <MetricCard label="Tổng chi tiêu" value={formatVnd(report.totalCost)} note={`${report.lots} lô đã mua`} />
        <MetricCard label="Mua nhiều nhất" value={top?.name ?? '–'} note={top ? `${formatBaseQuantity(top.dimension, top.quantity)}${top.totalCost > 0 ? ` · ${formatVnd(top.totalCost)}` : ''}` : undefined} />
      </View>
      <ChartCard title={`Chi tiêu theo ${GROUP_NAME[groupBy]}`} subtitle={`${rangeLabel(range.from, range.to)} · nghìn ₫`}>
        <BarChart data={buckets.map((b) => ({ label: b.label, value: b.totalCost, valueLabel: formatThousands(thousands(b.totalCost)) }))} />
      </ChartCard>
      {shares.length > 0 ? <ShareCard title="Cơ cấu chi tiêu theo loại" subtitle={rangeLabel(range.from, range.to)} shares={shares} /> : null}
      {foods.length > 0 ? (
        <View>
          <Text style={styles.sectionTitle}>Mặt hàng mua nhiều nhất</Text>
          {foods.map((f, i) => (
            <ReportRow key={f.foodId} name={`${i + 1}. ${f.name}`} value={wasteRowValue(f).replace('chưa đủ thông tin giá', 'chưa đủ giá')} />
          ))}
          {report.topFoods.length > 5 ? (
            <Pressable accessibilityRole="button" onPress={() => setAll(!all)}>
              <Text style={styles.link}>{all ? 'Thu gọn ‹' : `Bảng chi tiết: ${report.topFoods.length} mặt hàng mua nhiều nhất ›`}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {report.unpricedLots > 0 ? <Text style={styles.footnote}>{REPORT_MSG.unpricedFootnote(report.unpricedLots)}</Text> : null}
    </>
  );
}

/** UC21 · A3 tab Tiêu thụ: số bữa đã nấu, xu hướng theo ngày (chỉ nhóm khối lượng, BR16), cơ cấu theo loại, thực phẩm tiêu thụ nhiều nhất. */
export function ConsumptionView({ report, range }: ViewProps) {
  const [all, setAll] = useState(false);
  if (report.empty) return <EmptyNotice text={REPORT_MSG.empty} />;
  const buckets = fillSeries(report.series, report.groupBy, range);
  const massPoints = buckets.map((b) => ({ label: b.label, value: (b.quantities.mass ?? 0) / 1000 }));
  const hasMass = massPoints.some((p) => p.value > 0);
  const other = (['volume', 'count'] as const).filter((d) => (report.quantities[d] ?? 0) > 0);
  const shares = categoryShares(report.categories, 'consumption');
  const foods = all ? report.topFoods : report.topFoods.slice(0, 5);
  return (
    <>
      <View style={styles.metrics}>
        <MetricCard label="Số bữa đã nấu" value={String(report.cookedMeals)} note="trong kỳ" />
        <MetricCard label="Lô đã dùng" value={String(report.lots)} note={quantitiesText(report.quantities) || undefined} />
      </View>
      <ChartCard title={`Lượng tiêu thụ theo ${GROUP_NAME[report.groupBy]}`} subtitle={`Nhóm khối lượng (kg) · ${rangeLabel(range.from, range.to)}`}>
        {hasMass ? <LineChart points={massPoints} max={niceMax(Math.max(...massPoints.map((p) => p.value)))} unit="kg" /> : <Text style={styles.note}>Chưa có tiêu thụ thuộc nhóm khối lượng trong khoảng này.</Text>}
        {other.length > 0 ? <Text style={styles.note}>{`Không vẽ: ${other.map((d) => formatBaseQuantity(d, report.quantities[d]!)).join(', ')} (khác nhóm đại lượng, BR16).`}</Text> : null}
      </ChartCard>
      {shares.length > 0 ? <ShareCard title="Cơ cấu tiêu thụ theo loại" subtitle={`Theo khối lượng · ${rangeLabel(range.from, range.to)}`} shares={shares} /> : null}
      {foods.length > 0 ? (
        <View>
          <View style={styles.sectionRow}>
            <Text style={[styles.sectionTitle, { flex: 1 }]}>{`${report.topFoods.length} thực phẩm tiêu thụ nhiều nhất`}</Text>
            {report.topFoods.length > 5 ? (
              <Pressable accessibilityRole="button" onPress={() => setAll(!all)}>
                <Text style={styles.linkSmall}>{all ? 'Thu gọn ‹' : `Xem đủ ${report.topFoods.length} ›`}</Text>
              </Pressable>
            ) : null}
          </View>
          {foods.map((f, i) => (
            <ReportRow key={f.foodId} name={`${i + 1}. ${f.name}`} value={formatBaseQuantity(f.dimension, f.quantity)} />
          ))}
        </View>
      ) : null}
    </>
  );
}

/** UC21 · B tab Lãng phí: thẻ chỉ số kèm thay đổi so với kỳ trước, biểu đồ theo kỳ, theo lý do, thực phẩm bị bỏ nhiều nhất; E03b khi không có lô bị bỏ. */
export function WasteView({ report, range, preset, personal }: ViewProps & { personal: boolean }) {
  const prev = previousLabel(preset);
  const noWaste = report.empty || report.lots === 0;
  const metrics = (
    <View style={styles.metrics}>
      <MetricCard label="Lô bỏ đi" value={String(report.lots)} note={noWaste ? undefined : countChangeText(report.change.lots, prev)} />
      <MetricCard label="Giá trị lãng phí" value={formatVnd(report.totalCost)} note={noWaste ? undefined : costChangeText(report.totalCost, report.previous.totalCost, prev)} />
      <MetricCard label="Tỷ lệ lãng phí" value={percentText(report.wasteRate)} note={wasteRateCaption(report)} />
    </View>
  );
  if (noWaste) {
    return (
      <>
        {metrics}
        <View style={styles.good}>
          <View style={styles.goodIcon}>
            <Icon name="check" size={36} color={colors.green.secondary} />
          </View>
          <Text style={styles.goodTitle}>{REPORT_MSG.noWasteTitle}</Text>
          <Text style={styles.goodText}>{personal ? REPORT_MSG.noWastePersonal : REPORT_MSG.noWaste}</Text>
        </View>
      </>
    );
  }
  const buckets = fillSeries(report.series, report.groupBy, range);
  const reasons = reasonCounts(report.reasons);
  return (
    <>
      {metrics}
      <ChartCard title={`Lãng phí theo ${GROUP_NAME[report.groupBy]}`} subtitle={`Giá trị, nghìn ₫ · ${rangeLabel(range.from, range.to)}`}>
        <BarChart data={buckets.map((b) => ({ label: b.label, value: b.totalCost, valueLabel: formatThousands(thousands(b.totalCost)) }))} />
      </ChartCard>
      <ChartCard title="Theo lý do">
        <StackBar parts={reasons.map((r) => ({ key: r.reason, value: r.lots, color: WASTE_COLORS[r.reason] }))} />
        <View style={styles.legendRow}>
          {reasons.map((r) => (
            <LegendDot key={r.reason} color={WASTE_COLORS[r.reason]} label={`${r.reason} ${r.lots}`} />
          ))}
        </View>
      </ChartCard>
      {report.topFoods.length > 0 ? (
        <View>
          <Text style={styles.sectionTitle}>Bị bỏ nhiều nhất</Text>
          {report.topFoods.map((f) => (
            <ReportRow key={f.foodId} name={f.name} value={wasteRowValue(f)} valueMuted={f.totalCost === 0} note="Gợi ý: mua lượng nhỏ hơn mỗi lần" />
          ))}
        </View>
      ) : null}
      {report.unpricedLots > 0 ? <Text style={styles.footnote}>{REPORT_MSG.unpricedFootnote(report.unpricedLots)}</Text> : null}
    </>
  );
}

export function formatThousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function ReportError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Banner message={message} />
      <Pressable accessibilityRole="button" accessibilityLabel="Thử lại" onPress={onRetry}>
        <Text style={styles.link}>Thử lại</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  metrics: { flexDirection: 'row', gap: 8 },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  groupLabel: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  legendRow: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  sectionTitle: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20, color: colors.black },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  link: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.primary, paddingTop: 12 },
  linkSmall: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.green.primary },
  footnote: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  note: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  empty: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: colors.gray.g01 },
  emptyText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  good: { alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 32 },
  goodIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.green.light, alignItems: 'center', justifyContent: 'center' },
  goodTitle: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black, textAlign: 'center' },
  goodText: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, textAlign: 'center' },
});
