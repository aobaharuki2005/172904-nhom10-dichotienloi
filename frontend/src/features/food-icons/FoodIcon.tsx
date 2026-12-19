import { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { ART_SIZE } from './artCanvas';
import { foodArtFor } from './foodArt';

interface Props {
  /** Tên nguyên liệu tiếng Việt (có dấu hoặc không dấu). */
  name: string | null | undefined;
  size?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Ảnh pixel-art lưới 128×128 của nguyên liệu, tự nhận diện theo tên.
 * Không hiển thị chữ cái đầu: tên lạ dùng ảnh giỏ rau quả dự phòng.
 */
export function FoodIcon({ name, size = 40, style, testID }: Props) {
  const art = useMemo(() => foodArtFor(name), [name]);
  return (
    <View accessible={false} pointerEvents="none" testID={testID} style={[styles.box, { width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox={`0 0 ${ART_SIZE} ${ART_SIZE}`}>
        {art.layers.map((layer) => (
          <Path key={layer.color} d={layer.d} fill={layer.color} />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
