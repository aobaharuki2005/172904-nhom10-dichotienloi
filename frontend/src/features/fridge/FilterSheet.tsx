import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { chipFor, EMPTY_FILTER, type PantryFilter } from './fridge';
import { LOCATION_LABEL, LOCATIONS, type ExpiryState, type StorageLocation } from './status';

const EXPIRY_STATES: Exclude<ExpiryState, ''>[] = ['fresh', 'expiring', 'expired'];

interface Props {
  visible: boolean;
  value: PantryFilter;
  categories: { id: string; name: string }[];
  categoryCounts: Record<string, number>;
  onApply: (filter: PantryFilter) => void;
  onClose: () => void;
  subtitle?: string;
  /** Loại không có kết quả (đếm 0) bị làm mờ và không chọn được, như UC20 · 03. */
  dimEmpty?: boolean;
}

/** UC12 · E04: bảng lọc theo loại, vị trí và trạng thái hạn; giữ nháp tới khi bấm Áp dụng. */
export function FilterSheet({ visible, value, categories, categoryCounts, onApply, onClose, subtitle = 'Áp dụng cho thực phẩm trong tủ lạnh', dimEmpty }: Props) {
  return (
    <BottomSheet visible={visible} title="Bộ lọc" subtitle={subtitle} onClose={onClose}>
      <FilterForm value={value} categories={categories} categoryCounts={categoryCounts} onApply={onApply} onClose={onClose} dimEmpty={dimEmpty} />
    </BottomSheet>
  );
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function FilterForm({ value, categories, categoryCounts, onApply, onClose, dimEmpty }: Omit<Props, 'visible' | 'subtitle'>) {
  const [draft, setDraft] = useState<PantryFilter>(value);

  const reset = () => {
    setDraft(EMPTY_FILTER);
    onApply(EMPTY_FILTER);
    onClose();
  };
  const apply = () => {
    onApply(draft);
    onClose();
  };

  return (
    <View style={styles.form}>
      <Group title="Loại thực phẩm">
        {categories.map((c) => {
          const selected = draft.categoryIds.includes(c.id);
          return (
            <Chip
              key={c.id}
              label={`${c.name} (${categoryCounts[c.id] ?? 0})`}
              selected={selected}
              empty={!!dimEmpty && !selected && !(categoryCounts[c.id] ?? 0)}
              onPress={() => setDraft((d) => ({ ...d, categoryIds: toggle(d.categoryIds, c.id) }))}
            />
          );
        })}
      </Group>
      <Group title="Vị trí lưu trữ">
        {LOCATIONS.map((loc: StorageLocation) => (
          <Chip
            key={loc}
            label={LOCATION_LABEL[loc]}
            selected={draft.locations.includes(loc)}
            onPress={() => setDraft((d) => ({ ...d, locations: toggle(d.locations, loc) }))}
          />
        ))}
      </Group>
      <Group title="Trạng thái hạn dùng">
        {EXPIRY_STATES.map((s) => (
          <Chip
            key={s}
            label={chipFor(s).label}
            selected={draft.states.includes(s)}
            onPress={() => setDraft((d) => ({ ...d, states: toggle(d.states, s) }))}
          />
        ))}
      </Group>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Xóa bộ lọc" style={({ pressed }) => [styles.clear, pressed && styles.pressedClear]} onPress={reset}>
          <Text style={styles.clearText}>Xóa bộ lọc</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Áp dụng" style={({ pressed }) => [styles.apply, pressed && styles.pressedApply]} onPress={apply}>
          <Text style={styles.applyText}>Áp dụng</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

function Chip({ label, selected, onPress, empty }: { label: string; selected: boolean; onPress: () => void; empty?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: !!empty }}
      disabled={empty}
      style={[styles.chip, selected ? styles.chipOn : styles.chipOff, empty && styles.chipEmpty]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextOn : styles.chipTextOff]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  form: { paddingHorizontal: 16, paddingBottom: 8, gap: 16 },
  group: { gap: 8 },
  groupTitle: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.black },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 100, alignItems: 'center', justifyContent: 'center', flexShrink: 1 },
  chipOn: { backgroundColor: colors.green.primary },
  chipEmpty: { opacity: 0.4 },
  chipOff: { backgroundColor: colors.gray.g01 },
  chipText: { fontSize: 14, lineHeight: 20 },
  chipTextOn: { fontFamily: font.semibold, color: colors.white },
  chipTextOff: { fontFamily: font.medium, color: colors.gray.g04 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  clear: { flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gray.g01 },
  pressedClear: { backgroundColor: colors.gray.g02 },
  clearText: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.green.secondary },
  apply: { flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green.primary },
  pressedApply: { backgroundColor: colors.green.secondary },
  applyText: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.white },
});
