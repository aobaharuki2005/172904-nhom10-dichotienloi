import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { getMediaUrl } from '@/features/account/media';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Props = { objectId?: string | null; name?: string | null; size: number; uri?: string | null; label?: string };

/** Avatar tròn: ảnh riêng tư qua URL ký (Y05) nếu có, ngược lại chữ cái đầu trên nền xanh; chưa có tên thì nền xám. */
export function Avatar({ objectId, name, size, uri, label }: Props) {
  const url = useQuery({ queryKey: ['media-url', objectId], enabled: !uri && !!objectId, staleTime: 4 * 60 * 1000, queryFn: () => getMediaUrl(objectId!) });
  const [failed, setFailed] = useState<string | null>(null);
  const source = uri ?? url.data ?? null;
  const initial = name?.trim().charAt(0).toUpperCase() ?? '';
  const box = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.box, box, { backgroundColor: initial ? colors.green.primary : colors.gray.g02 }]}>
      {source && failed !== source ? (
        <Image accessibilityLabel={label} accessibilityIgnoresInvertColors source={{ uri: source }} style={box} onError={() => setFailed(source)} />
      ) : (
        <Text style={[styles.initial, { fontSize: Math.round(size * 0.44) }]}>{initial}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initial: { fontFamily: font.semibold, color: colors.white },
});
