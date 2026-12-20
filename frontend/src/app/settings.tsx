import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Icon } from '@/components/Icon';
import { SubHeader } from '@/components/SubHeader';
import { accountErrorMessage, getSettings, isAdministrator, saveSettings } from '@/features/account/account';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Settings = {
  reminderDays: number | null;
  expiryNotifyOn: boolean;
  assignmentNotifyOn: boolean;
  activityNotifyOn: boolean;
  reminderRunAt: string;
  defaultReminderDays: number;
};

function localDateAfter(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default function SettingsScreen() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const admin = isAdministrator();

  const mounted = useRef(true);
  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getSettings().then((value) => {
      if (mounted.current) setSettings(value);
    }).catch((e) => {
      if (mounted.current) setError(accountErrorMessage(e));
    }).finally(() => {
      if (mounted.current) setLoading(false);
    });
  }, []);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => { mounted.current = false; };
  }, [load]);

  async function update(patch: Partial<Pick<Settings, 'reminderDays' | 'expiryNotifyOn' | 'assignmentNotifyOn' | 'activityNotifyOn'>>) {
    if (!settings || saving) return;
    const before = settings;
    const next = { ...before, ...patch };
    setSettings(next);
    setSaving(true);
    setError(null);
    try {
      // Backend đặt lại ngưỡng về mặc định nếu PUT thiếu reminderDays, nên luôn gửi kèm giá trị hiện tại.
      await saveSettings({ reminderDays: next.reminderDays, ...patch });
    } catch (e) {
      setSettings(before);
      setError(accountErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const days = settings?.reminderDays ?? settings?.defaultReminderDays ?? 1;
  return (
    <View style={styles.screen}>
      <SubHeader title="Cài đặt thông báo" />
      <ScrollView contentContainerStyle={[styles.content, contentFrame.form]}>
        {error ? <Banner message={error} actionLabel={settings ? undefined : 'Thử lại'} onAction={settings ? undefined : load} /> : null}
        {loading ? <Text style={styles.muted}>Đang tải cài đặt…</Text> : settings ? <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Nhắc hạn dùng</Text>
            <ToggleRow label="Nhắc hạn dùng" value={settings.expiryNotifyOn} disabled={saving} onPress={() => void update({ expiryNotifyOn: !settings.expiryNotifyOn })} />
            <View style={styles.rule} />
            <View style={styles.daysHeading}>
              <Text style={styles.label}>Nhắc trước hạn dùng</Text>
              <Text style={styles.daysValue}>{days} ngày</Text>
            </View>
            <View style={styles.slider} accessibilityRole="adjustable" accessibilityLabel="Nhắc trước hạn dùng">
              {Array.from({ length: 7 }, (_, index) => index + 1).map((value) => (
                <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value} ngày`} accessibilityState={{ selected: days === value, disabled: loading || saving }} disabled={loading || saving} onPress={() => void update({ reminderDays: value })} style={styles.tickHit}>
                  <View style={[styles.tick, days >= value && styles.tickOn]} />
                </Pressable>
              ))}
            </View>
            <Text style={styles.helper}>Thực phẩm còn từ {days} ngày trở xuống được tính là Sắp hết hạn. Mặc định {settings.defaultReminderDays} ngày.</Text>
            <View style={styles.infoBanner}>
              <Icon name="alert" size={18} color={colors.green.dark} />
              <Text style={styles.infoText}>Ví dụ: hôm nay {localDateAfter(0)}, thực phẩm hết hạn sau {days} ngày ({localDateAfter(days)}) sẽ được nhắc.</Text>
            </View>
          </View>

          {!admin ? <View style={styles.card}>
            <Text style={styles.sectionTitle}>Thông báo nhóm</Text>
            <ToggleRow label="Phân công mua sắm" value={settings.assignmentNotifyOn} disabled={saving} onPress={() => void update({ assignmentNotifyOn: !settings.assignmentNotifyOn })} />
            <View style={styles.rule} />
            <ToggleRow label="Hoạt động nhóm" value={settings.activityNotifyOn} disabled={saving} onPress={() => void update({ activityNotifyOn: !settings.activityNotifyOn })} />
          </View> : null}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Giờ nhắc hằng ngày</Text>
            <View style={styles.readonlyRow}>
              <Text style={styles.label}>{settings.reminderRunAt}</Text>
              <Text accessibilityLabel="Đã khóa" style={styles.lock}>🔒</Text>
            </View>
          </View>
        </> : null}
      </ScrollView>
    </View>
  );
}

function ToggleRow({ label, value, disabled, onPress }: { label: string; value: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} disabled={disabled} onPress={onPress} style={styles.toggleRow}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.switch, value ? styles.switchOn : styles.switchOff]}><View style={[styles.knob, value ? styles.knobOn : styles.knobOff]} /></View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { gap: 16, padding: 16 },
  card: { gap: 16, padding: 16, borderRadius: 16, backgroundColor: colors.gray.g01 },
  sectionTitle: { color: colors.black, fontFamily: font.semibold, fontSize: 16, lineHeight: 22 },
  label: { color: colors.black, fontFamily: font.medium, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.gray.g04, fontFamily: font.regular, fontSize: 14 },
  toggleRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switch: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center', padding: 2 },
  switchOn: { backgroundColor: '#5DB075' },
  switchOff: { backgroundColor: '#E8E8E8' },
  knob: { width: 27, height: 27, borderRadius: 14, backgroundColor: colors.white },
  knobOn: { alignSelf: 'flex-end' },
  knobOff: { alignSelf: 'flex-start' },
  rule: { height: 1, backgroundColor: colors.gray.g02 },
  daysHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  daysValue: { color: colors.green.dark, fontFamily: font.semibold, fontSize: 14 },
  slider: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 32 },
  tickHit: { width: 36, height: 32, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.gray.g03 },
  tickOn: { backgroundColor: colors.green.primary },
  helper: { color: colors.gray.g04, fontFamily: font.regular, fontSize: 12, lineHeight: 18 },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, borderRadius: 12, backgroundColor: colors.green.light },
  infoText: { flex: 1, color: colors.green.dark, fontFamily: font.regular, fontSize: 12, lineHeight: 18 },
  readonlyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lock: { color: colors.gray.g04, fontSize: 18 },
});
