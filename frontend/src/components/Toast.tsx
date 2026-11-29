import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** Thông báo nổi ở đáy màn, tự ẩn sau 3 giây. */
export function Toast() {
  const message = useToastStore((s) => s.message);
  const action = useToastStore((s) => s.action);
  const hide = useToastStore((s) => s.hide);
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, action ? 8000 : 3000);
    return () => clearTimeout(timer);
  }, [message, action, hide]);
  if (!message) return null;
  return (
    <View pointerEvents={action ? 'box-none' : 'none'} style={[styles.wrap, { bottom: bottom + 24 }]}>
      <View accessibilityRole="alert" style={styles.box}>
        <Text style={[styles.text, action && styles.textFlex]}>{message}</Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            hitSlop={8}
            onPress={() => {
              hide();
              action.onPress();
            }}
          >
            <Text style={styles.action}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, backgroundColor: colors.black },
  textFlex: { flex: 1 },
  action: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.primary },
  text: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.white },
});
