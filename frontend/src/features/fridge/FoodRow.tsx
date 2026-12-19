import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MediaImage } from '@/components/MediaImage';
import { StatusChip, tonePalette } from '@/components/StatusChip';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { chipFor, initialOf, stateTone } from './fridge';
import type { ExpiryState } from './status';

interface Props {
  name: string;
  imageObjectId?: string;
  subtitle: string;
  quantity: string;
  state: ExpiryState;
  onPress?: () => void;
}

/** Dòng thực phẩm dùng chung (UC12 · A1, B2): ô chữ cái đầu, tên, dòng hạn dùng cùng tông, lượng và chip trạng thái (luôn có chữ, NFR04). */
export function FoodRow({ name, imageObjectId, subtitle, quantity, state, onPress }: Props) {
  const tone = stateTone(state);
  const p = tonePalette[tone];
  const chip = chipFor(state);
  const content = (
    <>
      <View style={[styles.tile, { backgroundColor: p.bg }]}>
        {imageObjectId
          ? <MediaImage objectId={imageObjectId} iconSize={20} style={styles.thumbnail} />
          : <Text style={[styles.initial, { color: p.fg }]}>{initialOf(name)}</Text>}
      </View>
      <View style={styles.main}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        <Text style={[styles.sub, { color: tone === 'green' ? colors.gray.g04 : p.fg }]} numberOfLines={2}>{subtitle}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.quantity}>{quantity}</Text>
        <StatusChip label={chip.label} tone={chip.tone} />
      </View>
    </>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={name} style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress}>
      {content}
    </Pressable>
  ) : (
    <View style={styles.row}>{content}</View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray.g02, backgroundColor: colors.white },
  pressed: { backgroundColor: colors.gray.g01 },
  tile: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbnail: { width: 48, height: 48 },
  initial: { fontFamily: font.semibold, fontSize: 18 },
  main: { flex: 1, gap: 2 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  right: { alignItems: 'flex-end', gap: 4 },
  quantity: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
});
