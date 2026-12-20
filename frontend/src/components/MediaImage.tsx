import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { getMediaUrl } from '@/features/account/media';
import { colors } from '@/theme/colors';

import { Icon } from './Icon';

/** Ảnh riêng tư lấy bằng URL tải đã ký (HELPER-MEDIA-READ); chưa có ảnh hoặc lỗi thì hiện ô giữ chỗ Gray/02 kèm icon ảnh. */
export function MediaImage({ objectId, style, iconSize = 24, fallback }: { objectId?: string | null; style?: StyleProp<ViewStyle>; iconSize?: number; fallback?: ReactNode }) {
  const url = useQuery({ queryKey: ['media-url', objectId], enabled: !!objectId, staleTime: 4 * 60 * 1000, queryFn: () => getMediaUrl(objectId!) });
  const [failedUrl, setFailedUrl] = useState<string>();
  const uri = url.data;
  return (
    <View style={[styles.box, style]}>
      {uri && failedUrl !== uri ? (
        <Image accessibilityIgnoresInvertColors source={{ uri }} style={styles.image} resizeMode="cover" onError={() => setFailedUrl(uri)} />
      ) : fallback ?? <Icon name="image" size={iconSize} color={colors.black} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.gray.g02, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
