import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { AdminHeader } from '@/features/admin/AdminHeader';
import { useAdminCategories, useAdminConfigs, useAdminUnits } from '@/features/admin/queries';
import { useToastStore } from '@/state/toast';
import { contentFrame, contentLayout, useContentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface Item {
  key: string;
  title: string;
  description: string;
  route?: string;
}

/** Các mục đã có màn đích; mục chưa dựng chỉ báo toast (cập nhật khi thêm màn ở K7.1–K7.3). */
const BUILT = new Set<string>(['users', 'configs', 'categories', 'units', 'foods', 'templates', 'audit']);

/** UC23 · 01 Trang Quản trị: lối vào danh mục dùng chung (UC23), Tài khoản (UC24), Cấu hình (UC25). */
export default function AdminHome() {
  const { expanded } = useContentLayout();
  const categories = useAdminCategories();
  const units = useAdminUnits();
  const configs = useAdminConfigs();
  const show = useToastStore((s) => s.show);

  const categoryCount = categories.data?.length;
  const unitCount = units.data?.length;
  const configCount = configs.data ? Object.keys(configs.data).length : undefined;

  const catalog: Item[] = [
    { key: 'foods', title: 'Thực phẩm dùng chung', description: 'Thực phẩm dùng chung và thực phẩm riêng chờ duyệt', route: '/admin/foods' },
    { key: 'categories', title: 'Loại mặt hàng', description: categoryCount === undefined ? ' ' : `${categoryCount} loại`, route: '/admin/categories' },
    {
      key: 'units',
      title: 'Đơn vị đo',
      description: unitCount === undefined ? 'Khối lượng, Thể tích, Số đếm' : `${unitCount} đơn vị · Khối lượng, Thể tích, Số đếm`,
      route: '/admin/units',
    },
    { key: 'templates', title: 'Công thức mẫu', description: 'Công thức mẫu công bố và nháp', route: '/admin/templates' },
  ];
  const system: Item[] = [
    { key: 'users', title: 'Tài khoản người dùng', description: 'Tìm kiếm, khóa, mở khóa, phân quyền', route: '/admin/users' },
    { key: 'audit', title: 'Nhật ký quản trị', description: 'Xem thay đổi tài khoản và cấu hình', route: '/admin/audit-logs' },
    { key: 'configs', title: 'Cấu hình hệ thống', description: configCount === undefined ? ' ' : `${configCount} tham số`, route: '/admin/configs' },
  ];

  const open = (item: Item) => {
    if (item.route && BUILT.has(item.key)) router.push(item.route as never);
    else show('Mục này chưa có trong bản hiện tại.');
  };

  return (
    <View style={styles.root}>
      <AdminHeader />
      <ScrollView contentContainerStyle={[styles.body, contentFrame.base, expanded && contentFrame.expanded, expanded && styles.columns]}>
        <View style={[styles.column, expanded && styles.expandedColumn]}>
          <Text accessibilityRole="header" style={styles.group}>Danh mục dùng chung</Text>
          {catalog.map((item) => <Row key={item.key} item={item} onPress={() => open(item)} />)}
        </View>
        <View style={[styles.column, expanded && styles.expandedColumn]}>
          <Text accessibilityRole="header" style={styles.group}>Hệ thống</Text>
          {system.map((item) => <Row key={item.key} item={item} onPress={() => open(item)} />)}
        </View>
      </ScrollView>
    </View>
  );
}

function Row({ item, onPress }: { item: Item; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item.title} style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        {item.description.trim() ? <Text style={styles.rowDesc}>{item.description}</Text> : null}
      </View>
      <Icon name="chevronRight" size={24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: contentLayout.sectionGap, paddingTop: 12, paddingBottom: 24 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: contentLayout.expandedGutter },
  column: { gap: 4, minWidth: 0 },
  expandedColumn: { flex: 1 },
  group: { fontFamily: font.semibold, fontSize: 16, color: colors.black, marginBottom: 0 },
  pressed: { backgroundColor: colors.gray.g01 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: contentLayout.touchTarget, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.gray.g02 },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: font.medium, fontSize: 15, color: colors.black },
  rowDesc: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
});
