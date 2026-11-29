import { router } from 'expo-router';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSessionStore } from '@/api';
import { Icon } from '@/components/Icon';
import { useSpaceStore } from '@/state/space';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { useActiveSpace } from './queries';
import { rememberSpace } from './rememberedSpace';

/** Bottom sheet chọn không gian; "Quản lý nhóm" mở UC05. */
export function SpaceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const { spaceId, spaces } = useActiveSpace();
  const setSpaceId = useSpaceStore((s) => s.setSpaceId);
  const userId = useSessionStore((s) => s.session?.userId);
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Đóng" style={styles.overlay} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: bottom + 16 }]}>
        <Text style={styles.title}>Chọn không gian</Text>
        {spaces.map((s) => (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityState={{ selected: s.id === spaceId }}
            style={styles.option}
            onPress={() => {
              setSpaceId(s.id);
              if (userId) void rememberSpace(userId, s.id);
              onClose();
            }}
          >
            <Text style={styles.optionText}>{s.kind === 'personal' ? 'Cá nhân' : s.name}</Text>
            {s.id === spaceId && <Icon name="check" color={colors.green.primary} />}
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quản lý nhóm"
          style={styles.option}
          onPress={() => {
            onClose();
            router.push('/group');
          }}
        >
          <Text style={styles.optionText}>Quản lý nhóm</Text>
          <Icon name="chevronRight" size={16} color={colors.gray.g04} />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { paddingHorizontal: 16, paddingTop: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.white },
  title: { marginBottom: 8, fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 51, paddingHorizontal: 4 },
  optionText: { fontFamily: font.medium, fontSize: 16, color: colors.black },
});
