import { forwardRef, useState, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { contentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon } from './Icon';

interface Props extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  /** Viền đỏ không kèm câu lỗi dưới ô (câu lỗi hiện chung cho nhiều ô). */
  invalid?: boolean;
  /** Gợi ý xám 12px dưới ô khi không có lỗi (ví dụ quy tắc mật khẩu). */
  hint?: string;
  trailing?: ReactNode;
}

/** Ô nhập theo kit Figma (Field): nhãn, hộp 50px, viền xanh khi focus, viền đỏ và gợi ý khi lỗi. */
export const Field = forwardRef<ComponentRef<typeof TextInput>, Props>(function Field(
  { label, error, invalid, hint, trailing, editable = true, multiline, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const border = error || invalid ? colors.red.primary : focused ? colors.green.primary : colors.gray.g02;
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, { borderColor: border, borderWidth: error || invalid || focused ? 1.5 : 1 }, !editable && styles.disabled, multiline && styles.multilineBox]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          editable={editable}
          placeholderTextColor={colors.gray.g03}
          multiline={multiline}
          style={[styles.input, multiline && styles.multilineInput]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {trailing}
      </View>
      {error ? (
        <View style={styles.helper}>
          <Icon name="alert" size={14} color={colors.red.dark} />
          <Text style={styles.helperText}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 6, alignSelf: 'stretch' },
  label: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: contentLayout.touchTarget + 2,
    paddingLeft: 16,
    paddingRight: 12,
    borderRadius: 8,
    backgroundColor: colors.gray.g01,
  },
  input: { flex: 1, paddingHorizontal: 0, paddingVertical: 8, fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  multilineBox: { minHeight: 86, alignItems: 'stretch' },
  multilineInput: { paddingVertical: 10, textAlignVertical: 'top' },
  disabled: { opacity: 0.5 },
  helper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hint: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  helperText: { flex: 1, fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.red.dark },
});
