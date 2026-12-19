import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { DashedAddRow } from '@/components/DashedAddRow';
import { SubHeader } from '@/components/SubHeader';
import { activeChip } from '@/features/admin/catalog';
import { CatalogRow } from '@/features/admin/CatalogParts';
import { useAdminCategories } from '@/features/admin/queries';
import { MSG33 } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC23 · 02 Loại mặt hàng (biến thể A): danh sách loại kèm trạng thái; "Thêm loại mặt hàng" và chạm một hàng để sửa. */
export default function AdminCategories() {
  const categories = useAdminCategories();
  useRefetchOnFocus(categories.refetch);
  return (
    <View style={styles.root}>
      <SubHeader title="Loại mặt hàng" subtitle="Danh mục dùng chung" />
      {categories.isError ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{MSG33}</Text>
          <Button label="Thử lại" onPress={() => void categories.refetch()} />
        </View>
      ) : categories.isLoading ? (
        <View style={styles.state}><ActivityIndicator color={colors.green.primary} /></View>
      ) : (
        <ScrollView contentContainerStyle={[styles.body, contentFrame.form]}>
          <DashedAddRow label="Thêm loại mặt hàng" onPress={() => router.push('/admin/category')} />
          <View>
            {(categories.data ?? []).map((c) => (
              <CatalogRow key={c.id} title={c.name} chip={activeChip(c.active)} onPress={() => router.push({ pathname: '/admin/category', params: { id: c.id } })} />
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  state: { flex: 1, gap: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  stateText: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
});
