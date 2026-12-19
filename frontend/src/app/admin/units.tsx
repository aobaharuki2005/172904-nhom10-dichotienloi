import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { DashedAddRow } from '@/components/DashedAddRow';
import { SubHeader } from '@/components/SubHeader';
import { activeChip } from '@/features/admin/catalog';
import { CatalogRow } from '@/features/admin/CatalogParts';
import { useAdminUnits } from '@/features/admin/queries';
import { groupUnits, unitSubtitle } from '@/features/admin/units';
import { MSG33 } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC23 · biến thể B Đơn vị đo: nhóm theo đại lượng (Khối lượng, Thể tích, Số đếm), mỗi đơn vị kèm hệ số quy đổi và trạng thái. */
export default function AdminUnits() {
  const units = useAdminUnits();
  useRefetchOnFocus(units.refetch);
  const all = units.data ?? [];
  return (
    <View style={styles.root}>
      <SubHeader title="Đơn vị đo" subtitle="Danh mục dùng chung" />
      {units.isError ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{MSG33}</Text>
          <Button label="Thử lại" onPress={() => void units.refetch()} />
        </View>
      ) : units.isLoading ? (
        <View style={styles.state}><ActivityIndicator color={colors.green.primary} /></View>
      ) : (
        <ScrollView contentContainerStyle={[styles.body, contentFrame.form]}>
          <DashedAddRow label="Thêm đơn vị đo" onPress={() => router.push('/admin/unit')} />
          {groupUnits(all).map((g) => (
            <View key={g.dimension}>
              <Text style={styles.group}>{g.label}</Text>
              {g.units.map((u) => (
                <CatalogRow
                  key={u.id}
                  title={u.name}
                  subtitle={unitSubtitle(u, all)}
                  chip={activeChip(u.active)}
                  onPress={() => router.push({ pathname: '/admin/unit', params: { id: u.id } })}
                />
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  group: { fontFamily: font.semibold, fontSize: 16, color: colors.black, marginTop: 4 },
  state: { flex: 1, gap: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  stateText: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
});
