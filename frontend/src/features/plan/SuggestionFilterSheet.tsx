import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Pill } from '@/components/Pill';
import { Stepper } from '@/components/Stepper';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { MEAL_SLOT_LABEL, MEAL_SLOTS, type MealSlot } from './plan';

export interface SuggestionFilter {
  mealSlot?: MealSlot;
  servings: number;
}

interface Props {
  visible: boolean;
  value: SuggestionFilter;
  onClose: () => void;
  onApply: (v: SuggestionFilter) => void;
}

/** UC18 · 01 Bộ lọc gợi ý: bữa (Tất cả, Sáng, Trưa, Tối) và số khẩu phần. */
export function SuggestionFilterSheet({ visible, value, onClose, onApply }: Props) {
  const [slot, setSlot] = useState<MealSlot | undefined>(value.mealSlot);
  const [servings, setServings] = useState(value.servings);
  useEffect(() => {
    if (visible) {
      setSlot(value.mealSlot);
      setServings(value.servings);
    }
  }, [visible]);

  return (
    <BottomSheet visible={visible} title="Lọc gợi ý" onClose={onClose}>
      <View style={styles.body}>
        <View style={styles.group}>
          <Text style={styles.label}>Bữa</Text>
          <View style={styles.pills}>
            <Pill label="Tất cả" selected={!slot} onPress={() => setSlot(undefined)} />
            {MEAL_SLOTS.map((s) => (
              <Pill key={s} label={MEAL_SLOT_LABEL[s]} selected={slot === s} onPress={() => setSlot(s)} />
            ))}
          </View>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Khẩu phần</Text>
          <Stepper label="khẩu phần" value={servings} onChange={setServings} />
        </View>
        <Button label="Áp dụng" onPress={() => onApply({ mealSlot: slot, servings })} />
      </View>
    </BottomSheet>
  );
}

/** Nhãn bộ lọc đang áp dụng: "Bữa tối · 4 khẩu phần" hoặc "Tất cả bữa · 3 khẩu phần". */
export function filterLabel(v: SuggestionFilter): string {
  return `${v.mealSlot ? `Bữa ${MEAL_SLOT_LABEL[v.mealSlot].toLowerCase()}` : 'Tất cả bữa'} · ${v.servings} khẩu phần`;
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 16 },
  group: { gap: 8 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
});
