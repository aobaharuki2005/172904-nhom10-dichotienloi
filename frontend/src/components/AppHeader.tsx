import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

interface Props {
  title: string;
  spaceName?: string;
  initial?: string;
  hasUnread?: boolean;
  onPressSpace?: () => void;
  onPressBell?: () => void;
  onPressAvatar?: () => void;
}

/** Đầu màn của năm tab: bộ chọn không gian, chuông hộp thư, avatar và tiêu đề lớn. */
export function AppHeader({ title, spaceName, initial, hasUnread, onPressSpace, onPressBell, onPressAvatar }: Props) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: top + 8 }]}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Chọn không gian" style={styles.switcher} onPress={onPressSpace}>
          <Text style={styles.spaceName}>{spaceName ?? ' '}</Text>
          <Icon name="chevronDown" size={16} />
        </Pressable>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hasUnread ? 'Hộp thư, có thông báo chưa đọc' : 'Hộp thư'}
            style={styles.bell}
            onPress={onPressBell}
          >
            <Icon name="bell" />
            {hasUnread ? <View style={styles.dot} /> : null}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Tài khoản" style={styles.avatar} onPress={onPressAvatar}>
            <Text style={styles.initial}>{initial ?? ''}</Text>
          </Pressable>
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: colors.white },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switcher: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 10,
    borderRadius: 100,
    backgroundColor: colors.gray.g01,
  },
  spaceName: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.black },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bell: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.red.primary,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.primary },
  initial: { fontFamily: font.semibold, fontSize: 16, color: colors.white },
  title: { fontFamily: font.semibold, fontSize: 30, lineHeight: 38, color: colors.black },
});
