import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { Icon } from '@/components/Icon';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { SORT_HINT, SORT_LABEL, type SortKey } from './fridge';

const KEYS: SortKey[] = ['expiry', 'name', 'intake'];

interface Props {
  visible: boolean;
  value: SortKey;
  onSelect: (key: SortKey) => void;
  onClose: () => void;
}

/** UC12 · E03: chọn kiểu sắp xếp danh sách thực phẩm trong tủ; chọn xong đóng ngay. */
export function SortSheet({ visible, value, onSelect, onClose }: Props) {
  return (
    <BottomSheet visible={visible} title="Sắp xếp" subtitle="Danh sách thực phẩm trong tủ" onClose={onClose}>
      <View style={styles.list}>
        {KEYS.map((k) => {
          const selected = k === value;
          const hint = SORT_HINT[k];
          return (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityLabel={SORT_LABEL[k]}
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() => {
                onSelect(k);
                onClose();
              }}
            >
              <View style={styles.texts}>
                <Text style={styles.label}>{SORT_LABEL[k]}</Text>
                {hint ? <Text style={styles.hint}>{hint}</Text> : null}
              </View>
              {selected ? <Icon name="check" size={20} color={colors.green.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingBottom: 8 },
  row: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  pressed: { backgroundColor: colors.gray.g01 },
  texts: { flex: 1, gap: 2 },
  label: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  hint: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
