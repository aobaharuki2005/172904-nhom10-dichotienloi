import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface Props {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

/** Bottom sheet dùng chung: nền Overlay đen 40%, tiêu đề + nút đóng, tránh bàn phím; nội dung dài thì cuộn trong 92% chiều cao còn lại. */
export function BottomSheet({ visible, title, subtitle, onClose, children }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [visible]);

  // Bàn phím mở thì sheet chỉ được cao trong phần còn lại phía trên bàn phím và dưới thanh trạng thái.
  const availableHeight = windowHeight - keyboardHeight - top;
  const maxHeight = Math.max(0, Math.min(windowHeight * 0.92, availableHeight));

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}>
        <Pressable accessibilityLabel="Đóng" style={styles.overlay} onPress={onClose} />
        <View
          testID="bottom-sheet"
          accessibilityViewIsModal
          style={[styles.sheet, { paddingBottom: keyboardHeight > 0 ? 16 : bottom + 16, maxHeight }]}
        >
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
  sheet: { width: '100%', maxWidth: contentLayout.compactWidth, alignSelf: 'center', borderTopLeftRadius: contentLayout.panelRadius, borderTopRightRadius: contentLayout.panelRadius, backgroundColor: colors.white },
  body: { flexGrow: 0, flexShrink: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, paddingTop: 16, paddingBottom: 8 },
  titles: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
  close: { width: contentLayout.touchTarget, height: contentLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
