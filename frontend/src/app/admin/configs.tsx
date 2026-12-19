import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { SubHeader } from '@/components/SubHeader';
import { putAdminConfigs, type ConfigValue } from '@/features/admin/admin';
import { CONFIG_DEFS, configHint, configSaveError, currentValue, displayValue, type ConfigDef } from '@/features/admin/configs';
import { ConfigSheet } from '@/features/admin/ConfigSheet';
import { useAdminConfigs } from '@/features/admin/queries';
import { MSG10, MSG33 } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { useToastStore } from '@/state/toast';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC25 · 01–03 Cấu hình hệ thống: danh sách tham số, sửa trong sheet kèm giá trị cũ/mới, lưu nguyên tử (D09). */
export default function AdminConfigs() {
  const configs = useAdminConfigs();
  useRefetchOnFocus(configs.refetch);
  const qc = useQueryClient();
  const show = useToastStore((s) => s.show);
  const [editing, setEditing] = useState<ConfigDef | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (def: ConfigDef, value: ConfigValue) => {
    setBusy(true);
    setError(null);
    try {
      await putAdminConfigs({ [def.key]: value });
      await qc.invalidateQueries({ queryKey: ['admin', 'configs'] });
      setEditing(null);
      show(MSG10);
    } catch (e) {
      setError(configSaveError(def, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <SubHeader title="Cấu hình hệ thống" subtitle="Quản trị" />
      <Button label="Nhật ký quản trị" variant="secondary" onPress={() => router.push('/admin/audit-logs')} />
      {configs.isError ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{MSG33}</Text>
          <Button label="Thử lại" onPress={() => void configs.refetch()} />
        </View>
      ) : configs.isLoading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.green.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.body, contentFrame.form]}>
          {CONFIG_DEFS.map((def) => {
            const value = currentValue(configs.data, def);
            return (
              <Pressable
                key={def.key}
                accessibilityRole="button"
                accessibilityLabel={def.title}
                style={styles.row}
                onPress={() => {
                  setError(null);
                  setEditing(def);
                }}
              >
                <View style={styles.rowText}>
                  <Text style={styles.title}>{def.title}</Text>
                  <Text style={styles.hint}>{configHint(def)}</Text>
                </View>
                <Text style={styles.value}>{displayValue(def, value)}</Text>
                <Icon name="chevronRight" size={24} />
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <ConfigSheet
        def={editing}
        current={editing ? currentValue(configs.data, editing) : undefined}
        loading={busy}
        error={error}
        onClose={() => setEditing(null)}
        onConfirm={(v) => editing && void save(editing, v)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  rowText: { flex: 1, gap: 1 },
  title: { fontFamily: font.medium, fontSize: 14, color: colors.black },
  hint: { fontFamily: font.regular, fontSize: 12, color: colors.gray.g04 },
  value: { fontFamily: font.semibold, fontSize: 14, color: colors.black },
  state: { flex: 1, gap: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  stateText: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
});
