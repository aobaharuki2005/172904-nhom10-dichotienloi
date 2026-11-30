import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { useCatalog, useFoodSuggest } from '@/features/catalog/queries';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { suggestionMeta, type FoodSuggestion } from './stock';

export interface Choice {
  id: string;
  label: string;
}

/** Ô chọn kiểu danh sách thả xuống: nhãn, hộp xám 50px và mũi tên; chạm để mở ChoiceSheet. */
export function SelectBox({ label, value, placeholder = 'Chọn', error, onPress, disabled }: { label: string; value?: string; placeholder?: string; error?: string; onPress: () => void; disabled?: boolean }) {
  return (
    <View style={styles.selectWrap}>
      <Text style={styles.selectLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        style={[styles.selectBox, error ? styles.selectError : null, disabled && styles.selectDisabled]}
        onPress={onPress}
      >
        <Text style={[styles.selectText, !value && styles.placeholder]} numberOfLines={1}>{value || placeholder}</Text>
        <Icon name="chevronDown" size={20} color={colors.gray.g04} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/** Bottom sheet chọn một mục trong danh sách ngắn (vị trí lưu trữ, đơn vị, loại thực phẩm). */
export function ChoiceSheet({ visible, title, options, selectedId, onSelect, onClose }: { visible: boolean; title: string; options: Choice[]; selectedId?: string | null; onSelect: (id: string) => void; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <View style={styles.sheetList}>
        {options.map((o) => (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: o.id === selectedId }}
            style={[styles.option, o.id === selectedId && styles.optionOn]}
            onPress={() => onSelect(o.id)}
          >
            <Text style={styles.optionText}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

/** UC11 · E01c: tìm và chọn thực phẩm trong danh mục cho mặt hàng tên tự do. */
export function FoodPickerSheet({ visible, spaceId, initialQuery, onPick, onClose }: { visible: boolean; spaceId: string | null; initialQuery: string; onPick: (food: FoodSuggestion) => void; onClose: () => void }) {
  const [query, setQuery] = useState<string | null>(null);
  const catalog = useCatalog().data;
  const text = query ?? initialQuery;
  const suggest = useFoodSuggest(visible ? spaceId : null, text);
  const hits = suggest.data ?? [];
  return (
    <BottomSheet visible={visible} title="Chọn thực phẩm" subtitle="Danh mục thực phẩm của nhóm" onClose={() => { setQuery(null); onClose(); }}>
      <View style={styles.pickerBody}>
        <Field label="Tên thực phẩm" value={text} onChangeText={setQuery} placeholder="Ví dụ: Rau muống" />
        {text.trim().length < 2 ? (
          <Text style={styles.hint}>Nhập ít nhất 2 ký tự để tìm.</Text>
        ) : suggest.isError ? (
          <Text style={styles.hint}>Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.</Text>
        ) : hits.length === 0 && !suggest.isLoading ? (
          <Text style={styles.hint}>Không tìm thấy thực phẩm khớp.</Text>
        ) : (
          hits.map((h) => (
            <Pressable key={h.id} accessibilityRole="button" accessibilityLabel={h.name} style={styles.hit} onPress={() => { setQuery(null); onPick(h); }}>
              <Text style={styles.hitName}>{h.name}</Text>
              <Text style={styles.hitMeta}>{suggestionMeta(h, catalog)}</Text>
            </Pressable>
          ))
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  selectWrap: { gap: 6 },
  selectLabel: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  selectBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 50, paddingLeft: 12, paddingRight: 8, borderRadius: 8, backgroundColor: colors.gray.g01, borderWidth: 1, borderColor: 'transparent' },
  selectError: { borderColor: colors.red.primary },
  selectDisabled: { opacity: 0.6 },
  selectText: { flex: 1, fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  placeholder: { color: colors.gray.g03 },
  error: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.red.dark },
  sheetList: { paddingHorizontal: 16, paddingBottom: 8, gap: 4 },
  option: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 8 },
  optionOn: { backgroundColor: colors.green.light },
  optionText: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  pickerBody: { paddingHorizontal: 16, gap: 8 },
  hint: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04, paddingVertical: 8 },
  hit: { paddingVertical: 10, gap: 2, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  hitName: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  hitMeta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
