import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

interface Props {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  accessibilityLabel?: string;
  autoFocus?: boolean;
}

/** Ô tìm kiếm có thể gõ (Search Bar kit Figma: nền Gray/01, kính lúp, nút xóa khi có chữ). */
export function SearchInput({ value, onChangeText, placeholder, accessibilityLabel, autoFocus }: Props) {
  return (
    <View style={styles.bar}>
      <Icon name="search" size={20} color={colors.gray.g04} />
      <TextInput
        accessibilityLabel={accessibilityLabel ?? placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.gray.g03}
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={styles.input}
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Xóa nội dung tìm" hitSlop={10} onPress={() => onChangeText('')}>
          <Icon name="clear" size={18} color={colors.gray.g04} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.gray.g01 },
  input: { flex: 1, padding: 0, fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: colors.black },
});
