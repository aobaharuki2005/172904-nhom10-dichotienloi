import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { DashedAddRow } from '@/components/DashedAddRow';
import { SearchInput } from '@/components/SearchInput';
import { SubHeader } from '@/components/SubHeader';
import { CatalogRow } from '@/features/admin/CatalogParts';
import { useAdminTemplates } from '@/features/admin/queries';
import { templateChip, templateCounts, templateSubtitle } from '@/features/admin/templates';
import { MSG18, MSG33 } from '@/features/shared/messages';
import { useRefetchOnFocus } from '@/features/shared/useRefetchOnFocus';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC23 · biến thể C Công thức mẫu: danh sách kèm trạng thái Công bố/Nháp/Đã ẩn; thêm mới và sửa. */
export default function AdminTemplates() {
  const templates = useAdminTemplates();
  useRefetchOnFocus(templates.refetch);
  const [q, setQ] = useState('');
  const all = templates.data ?? [];
  const c = templateCounts(all);
  const term = q.trim().toLocaleLowerCase('vi');
  const shown = all.filter((t) => !term || t.name.toLocaleLowerCase('vi').includes(term)).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  return (
    <View style={styles.root}>
      <SubHeader title="Công thức mẫu" subtitle={templates.data ? `${all.length} công thức · ${c.published} công bố, ${c.draft} nháp${c.hidden ? `, ${c.hidden} ẩn` : ''}` : 'Danh mục dùng chung'} />
      <View style={styles.top}>
        <SearchInput value={q} onChangeText={setQ} placeholder="Tìm theo tên công thức" />
      </View>
      {templates.isError ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{MSG33}</Text>
          <Button label="Thử lại" onPress={() => void templates.refetch()} />
        </View>
      ) : templates.isLoading ? (
        <View style={styles.state}><ActivityIndicator color={colors.green.primary} /></View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={<View style={styles.add}><DashedAddRow label="Thêm công thức mẫu" onPress={() => router.push('/admin/template')} /></View>}
          ListEmptyComponent={<Text style={styles.empty}>{all.length === 0 ? 'Chưa có công thức mẫu nào.' : MSG18}</Text>}
          renderItem={({ item }) => (
            <CatalogRow title={item.name} subtitle={templateSubtitle(item)} chip={templateChip(item.status as never)} onPress={() => router.push({ pathname: '/admin/template', params: { id: item.id } })} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  top: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  add: { paddingTop: 8, paddingBottom: 4 },
  empty: { paddingVertical: 24, fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
  state: { flex: 1, gap: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  stateText: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: colors.gray.g04 },
});
