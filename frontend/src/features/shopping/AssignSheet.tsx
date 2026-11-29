import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { assignedCount, type ShoppingItem } from '@/features/shopping/shopping';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

export interface AssignMember {
  userId: string;
  fullName: string;
  role: string;
}

type Choice = { userId: string } | 'unassign' | null;

interface Props {
  visible: boolean;
  count: number;
  members: AssignMember[];
  items: ShoppingItem[];
  allItems: ShoppingItem[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (userId: string | null) => void;
}

/** Chọn người được giao cho các mặt hàng đã chọn (UC08-B); chọn "Bỏ phân công" trả mặt hàng về Cần mua. */
export function AssignSheet({ visible, count, members, items, allItems, busy, error, onClose, onSubmit }: Props) {
  const [choice, setChoice] = useState<Choice>(null);
  useEffect(() => {
    if (visible) setChoice(null);
  }, [visible]);

  const assignedInSelection = items.filter((i) => i.status === 'assigned').length;
  const selectedUserId = choice && choice !== 'unassign' ? choice.userId : null;

  return (
    <BottomSheet visible={visible} title={`Giao ${count} mặt hàng cho`} onClose={onClose}>
      {members.map((m) => {
        const selected = selectedUserId === m.userId;
        const label = m.role === 'leader' ? `${m.fullName} (Trưởng nhóm)` : m.fullName;
        return (
          <Pressable
            key={m.userId}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected }}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            onPress={() => setChoice({ userId: m.userId })}
          >
            <View style={styles.main}>
              <Text style={[styles.name, selected && styles.nameSelected]}>{label}</Text>
              <Text style={styles.sub}>{`Đang được giao ${assignedCount(allItems, m.userId)} mặt hàng`}</Text>
            </View>
            {selected ? <Icon name="check" size={20} color={colors.green.primary} /> : null}
          </Pressable>
        );
      })}

      {assignedInSelection > 0 ? (
        <Pressable
          accessibilityRole="radio"
          accessibilityLabel="Bỏ phân công"
          accessibilityState={{ checked: choice === 'unassign' }}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          onPress={() => setChoice('unassign')}
        >
          <View style={styles.main}>
            <Text style={[styles.name, choice === 'unassign' && styles.nameSelected]}>Bỏ phân công</Text>
            <Text style={styles.sub}>{`Trả ${assignedInSelection} mặt hàng về Cần mua`}</Text>
          </View>
          {choice === 'unassign' ? <Icon name="check" size={20} color={colors.green.primary} /> : null}
        </Pressable>
      ) : null}

      <View style={styles.footer}>
        {error ? <Banner message={error} /> : null}
        <Button label="Giao việc" loading={busy} disabled={!choice} onPress={() => onSubmit(selectedUserId)} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  pressed: { backgroundColor: colors.gray.g01 },
  main: { flex: 1, gap: 2 },
  name: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  nameSelected: { fontFamily: font.semibold },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  footer: { gap: 12, paddingHorizontal: 16, paddingTop: 16 },
});
