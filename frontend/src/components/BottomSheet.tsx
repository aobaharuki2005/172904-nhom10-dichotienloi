import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface Props {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

/** Bottom sheet dùng chung: nền Overlay đen 40%, tiêu đề + nút đóng, tránh bàn phím; nội dung dài thì cuộn trong 92% chiều cao màn hình. */
export function BottomSheet({ visible, title, subtitle, onClose, children }: Props) {
  const { bottom } = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable accessibilityLabel="Đóng" style={styles.overlay} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: bottom + 16, maxHeight: windowHeight * 0.92 }]}>
          <View style={styles.header}>
            <View style={styles.titles}>
              <Text style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={onClose}>
              <Icon name="clear" size={18} color={colors.black} />
            </Pressable>
          </View>
          <ScrollView style={styles.body} bounces={false} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white },
  body: { flexGrow: 0, flexShrink: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, paddingTop: 16, paddingBottom: 8 },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
