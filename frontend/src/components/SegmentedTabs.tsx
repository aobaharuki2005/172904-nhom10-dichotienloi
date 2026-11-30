import { Pressable, StyleSheet, Text, View } from 'react-native';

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
            <Text style={selected ? styles.on : styles.off} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', height: 40, padding: 3, borderRadius: 12, backgroundColor: colors.gray.g01 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  selected: { backgroundColor: colors.white, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  on: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.black },
  off: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
