import { Modal, StyleSheet, Text, View } from 'react-native';

import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Button } from './Button';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** danger: nút chính nền Red/Dark. */
  tone?: 'default' | 'danger';
  primaryLoading?: boolean;
}

/** Hộp thoại giữa màn (Dialog Default) trên nền Overlay đen 40%. */
export function Dialog({ visible, title, message, primaryLabel, onPrimary, secondaryLabel, onSecondary, tone = 'default', primaryLoading }: Props) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onSecondary}>
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <Button label={primaryLabel} variant={tone === 'danger' ? 'danger' : 'primary'} loading={primaryLoading} onPress={onPrimary} />
            {secondaryLabel ? <Button label={secondaryLabel} variant="secondary" onPress={onSecondary} /> : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, backgroundColor: 'rgba(0,0,0,0.4)' },
  card: { width: '100%', maxWidth: 440, gap: 8, paddingTop: 24, paddingBottom: 20, paddingHorizontal: 20, borderRadius: contentLayout.panelRadius, backgroundColor: colors.white },
  title: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  message: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  actions: { gap: 4, paddingTop: 12 },
});
