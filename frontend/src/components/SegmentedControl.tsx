import { Pressable, StyleSheet, Text, View } from 'react-native';

import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

/** Điều khiển chia đôi kiểu pill (kit Figma Segmented): mục chọn là pill trắng bên trong khung xám. */
export function SegmentedControl<T extends string>({ options, value, onChange }: { options: SegmentOption<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.track}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected }}
            style={[styles.segment, selected && styles.selected]}
            onPress={() => onChange(o.value)}
          >
            <Text style={selected ? styles.labelOn : styles.labelOff}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', minHeight: contentLayout.touchTarget + 4, padding: 2, borderRadius: 100, borderWidth: 1, borderColor: colors.gray.g02, backgroundColor: colors.gray.g01 },
  segment: { flex: 1, minWidth: 0, paddingVertical: 5, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 100 },
  selected: { backgroundColor: colors.white },
  labelOn: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.green.dark, textAlign: 'center' },
  labelOff: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.gray.g04, textAlign: 'center' },
});
