import { Pressable, StyleSheet, Text, View } from 'react-native';

import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

export interface SegmentedTab<T extends string> {
  value: T;
  label: string;
}

/** Ba tab ngang theo kit Figma (Segmented Tabs): khung Gray/01 cao 40 bo 12, mục chọn là thẻ trắng có bóng nhẹ. */
export function SegmentedTabs<T extends string>({ tabs, value, onChange }: { tabs: SegmentedTab<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.track}>
      {tabs.map((t) => {
        const selected = t.value === value;
        return (
          <Pressable key={t.value} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected }} style={[styles.item, selected && styles.selected]} onPress={() => onChange(t.value)}>
            <Text style={selected ? styles.on : styles.off}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', minHeight: contentLayout.touchTarget + 6, padding: 3, borderRadius: contentLayout.controlRadius, backgroundColor: colors.gray.g01 },
  item: { flex: 1, minWidth: 0, paddingVertical: 6, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  selected: { backgroundColor: colors.white, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  on: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, textAlign: 'center', color: colors.black },
  off: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, textAlign: 'center', color: colors.gray.g04 },
});
