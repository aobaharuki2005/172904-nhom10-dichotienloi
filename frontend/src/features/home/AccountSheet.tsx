import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface Props {
  visible: boolean;
  onClose: () => void;
  name: string;
  subtitle: string;
  onLogout: () => void;
  onProfile?: () => void;
  onSettings?: () => void;
  onChangePassword?: () => void;
  onStats?: () => void;
}

/** Menu tài khoản (UC02 · B1) mở từ avatar; "Đăng xuất" là hàng cuối màu đỏ. */
export function AccountSheet({ visible, onClose, name, subtitle, onLogout, onProfile, onSettings, onChangePassword, onStats }: Props) {
  const { bottom } = useSafeAreaInsets();
  const items: { label: string; onPress?: () => void; danger?: boolean }[] = [
    { label: 'Hồ sơ cá nhân', onPress: onProfile },
    { label: 'Cài đặt', onPress: onSettings },
    { label: 'Đổi mật khẩu', onPress: onChangePassword },
    ...(onStats ? [{ label: 'Thống kê', onPress: onStats }] : []),
    { label: 'Đăng xuất', onPress: onLogout, danger: true },
  ];
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: bottom + 8 }]}>
        <View style={styles.header}>
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <View style={styles.titleText}>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.subtitle}>{subtitle}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.closeButton} onPress={onClose}>
              <Icon name="clear" size={22} color={colors.gray.g04} />
            </Pressable>
          </View>
        </View>
        <View style={styles.list}>
          {items.map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={styles.row}
              onPress={item.onPress}
            >
              <Text style={[styles.rowText, item.danger && styles.dangerText]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white },
  header: { alignItems: 'center', gap: 12, paddingLeft: 16, paddingRight: 8, paddingTop: 8, paddingBottom: 12 },
  handle: { width: 36, height: 5, borderRadius: 100, backgroundColor: colors.gray.g03 },
  titleRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 12 },
  titleText: { flex: 1, gap: 2 },
  name: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  closeButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: 16 },
  row: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  rowText: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  dangerText: { color: colors.red.dark },
});
