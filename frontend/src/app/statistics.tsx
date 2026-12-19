import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomCtaBar } from '@/components/BottomCtaBar';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Icon } from '@/components/Icon';
import { SegmentedTabs } from '@/components/SegmentedTabs';
import { useCatalog } from '@/features/catalog/queries';
import { ChoiceSheet, SelectBox } from '@/features/fridge/pickers';
import { useActiveSpace } from '@/features/home/queries';
import { runExport } from '@/features/reports/exportFlow';
import { useReport } from '@/features/reports/queries';
import { effectiveGroupBy, defaultGroupBy, EXPORT_MSG, presetRange, type DateRange, type ExportFormat, type GroupBy, type Preset, type ReportType } from '@/features/reports/reports';
import { CustomRangeSheet, RangeBar } from '@/features/reports/StatsParts';
import { ConsumptionView, ReportError, SpendingView, WasteView } from '@/features/reports/StatsViews';
import { failureMessage } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { useToastStore } from '@/state/toast';
import { contentFrame, useContentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const TABS: { value: ReportType; label: string }[] = [
  { value: 'spending', label: 'Mua sắm' },
  { value: 'consumption', label: 'Tiêu thụ' },
  { value: 'waste', label: 'Lãng phí' },
];
const ALL = 'all';

/** UC21 Thống kê (mở từ menu avatar) kèm UC22 xuất báo cáo ở tab Tiêu thụ và Lãng phí. */
export default function StatisticsScreen() {
  const { expanded } = useContentLayout();
  const { top } = useSafeAreaInsets();
  const { spaceId, space } = useActiveSpace();
  const catalog = useCatalog().data;
  const [tab, setTab] = useState<ReportType>('spending');
  const [preset, setPreset] = useState<Preset>('month');
  const [custom, setCustom] = useState<DateRange | null>(null);
  const [spendGroup, setSpendGroup] = useState<GroupBy>('week');
  const [categoryId, setCategoryId] = useState<string>(ALL);
  const [customOpen, setCustomOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [formatOpen, setFormatOpen] = useState(false);
  const [creating, setCreating] = useState<ExportFormat | null>(null);
  const [exportError, setExportError] = useState<{ message: string; format: ExportFormat } | null>(null);
  const abort = useRef({ aborted: false });
  const show = useToastStore((s) => s.show);

  useEffect(() => {
    const signal = abort.current;
    return () => {
      signal.aborted = true;
    };
  }, []);

  const range = useMemo<DateRange>(() => (preset === 'custom' && custom ? custom : presetRange(preset === 'week' ? 'week' : 'month')), [preset, custom]);
  const groupBy = effectiveGroupBy(tab === 'spending' ? spendGroup : defaultGroupBy(tab, range), range);
  const report = useReport(tab, { from: range.from, to: range.to, groupBy, categoryId: tab === 'consumption' && categoryId !== ALL ? categoryId : undefined });
  useRefetchOnFocus(report.refetch);

  const personal = space?.kind === 'personal';
  const spaceLabel = personal ? 'Cá nhân' : (space?.name ?? '');
  const categories = catalog?.categories ?? [];
  const canExport = tab !== 'spending' && report.isSuccess && !report.data.empty && !(tab === 'waste' && report.data.lots === 0);

  function pickPreset(p: Preset) {
    if (p === 'custom') setCustomOpen(true);
    else setPreset(p);
  }

  async function startExport(format: ExportFormat) {
    if (!spaceId || tab === 'spending') return;
    setFormatOpen(false);
    setExportError(null);
    setCreating(format);
    show(EXPORT_MSG.creating(format));
    const outcome = await runExport({ spaceId, type: tab, range, groupBy, format, signal: abort.current });
    if (abort.current.aborted) return;
    setCreating(null);
    if (outcome.kind === 'failed' || outcome.kind === 'timeout' || outcome.kind === 'offline') setExportError({ message: outcome.message, format });
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.back} onPress={() => router.back()}>
          <Icon name="chevronLeft" />
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={styles.title}>Thống kê</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{spaceLabel}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.body, contentFrame.form, expanded && contentFrame.expanded]} keyboardShouldPersistTaps="handled">
        <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
        <RangeBar preset={preset} range={range} onPreset={pickPreset} />
        {tab === 'consumption' ? (
          <SelectBox label="Loại thực phẩm" value={categoryId === ALL ? 'Tất cả loại' : categories.find((c) => c.id === categoryId)?.name} onPress={() => setCategoryOpen(true)} />
        ) : null}
        {report.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.green.primary} />
          </View>
        ) : report.isError ? (
          <ReportError message={failureMessage(report.error)} onRetry={() => void report.refetch()} />
        ) : report.data ? (
          tab === 'spending' ? (
            <SpendingView report={report.data} range={range} preset={preset} groupBy={groupBy} onGroupBy={setSpendGroup} />
          ) : tab === 'consumption' ? (
            <ConsumptionView report={report.data} range={range} preset={preset} />
          ) : (
            <WasteView report={report.data} range={range} preset={preset} personal={!!personal} />
          )
        ) : null}
      </ScrollView>

      {tab !== 'spending' ? (
        <BottomCtaBar>
          <Button label="Xuất báo cáo" disabled={!canExport || !!creating} loading={!!creating} onPress={() => setFormatOpen(true)} />
        </BottomCtaBar>
      ) : null}

      <CustomRangeSheet
        key={`${custom?.from}-${custom?.to}-${customOpen}`}
        visible={customOpen}
        initial={custom ?? range}
        onClose={() => setCustomOpen(false)}
        onApply={(r) => {
          setCustom(r);
          setPreset('custom');
          setCustomOpen(false);
        }}
      />
      <ChoiceSheet
        visible={categoryOpen}
        title="Loại thực phẩm"
        options={[{ id: ALL, label: 'Tất cả loại' }, ...categories.map((c) => ({ id: c.id, label: c.name }))]}
        selectedId={categoryId}
        onSelect={(id) => {
          setCategoryId(id);
          setCategoryOpen(false);
        }}
        onClose={() => setCategoryOpen(false)}
      />
      <BottomSheet visible={formatOpen} title="Xuất báo cáo" subtitle="Chọn định dạng tệp" onClose={() => setFormatOpen(false)}>
        <View style={styles.formats}>
          <Button label="PDF – có biểu đồ" onPress={() => void startExport('pdf')} />
          <Button label="CSV – bảng dữ liệu" variant="secondary" onPress={() => void startExport('csv')} />
          <Button label="Hủy" variant="secondary" onPress={() => setFormatOpen(false)} />
        </View>
      </BottomSheet>
      <Dialog
        visible={!!exportError}
        title="Không tạo được báo cáo"
        message={exportError?.message ?? ''}
        primaryLabel="Thử lại"
        onPrimary={() => exportError && void startExport(exportError.format)}
        secondaryLabel="Đóng"
        onSecondary={() => setExportError(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 16, paddingBottom: 8 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  body: { gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },
  center: { paddingVertical: 48, alignItems: 'center' },
  formats: { gap: 4, paddingHorizontal: 16, paddingTop: 4 },
});
