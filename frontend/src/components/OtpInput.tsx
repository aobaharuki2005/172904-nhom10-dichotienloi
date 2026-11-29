import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  error?: boolean;
  editable?: boolean;
  autoFocus?: boolean;
}

/** Ô nhập mã OTP: một TextInput phủ trên hàng ô hiển thị từng chữ số. */
export function OtpInput({ value, onChange, onComplete, length = 6, error, editable = true, autoFocus }: Props) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const cells = Array.from({ length }, (_, i) => value[i] ?? '');
  const activeIndex = value.length;

  const handleChange = (raw: string) => {
    const next = raw.replace(/\D/g, '').slice(0, length);
    onChange(next);
    if (next.length === length && value.length < length) onComplete?.(next);
  };

  return (
    <Pressable
      accessible={false}
      disabled={!editable}
      onPress={() => inputRef.current?.focus()}
      style={styles.wrap}
    >
      <View style={styles.row}>
        {cells.map((digit, index) => {
          const isActive = focused && !error && editable && index === activeIndex;
          const borderColor = error ? colors.red.primary : isActive ? colors.green.primary : colors.gray.g02;
          const borderWidth = error || isActive ? 2 : 1;
          return (
            <View
              key={index}
              accessible={false}
              testID={`otp-cell-${index}`}
              style={[styles.cell, { borderColor, borderWidth }]}
            >
              <Text style={styles.digit}>{digit}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        accessibilityLabel="Mã xác thực"
        allowFontScaling={false}
        autoComplete="sms-otp"
        autoFocus={autoFocus}
        caretHidden
        editable={editable}
        keyboardType="number-pad"
        maxLength={length}
        onBlur={() => setFocused(false)}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        style={styles.input}
        textContentType="oneTimeCode"
        value={value}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', height: 56 },
  row: { flexDirection: 'row', gap: 9, alignSelf: 'flex-start' },
  cell: {
    width: 48,
    height: 56,
    borderRadius: 10,
    backgroundColor: colors.gray.g01,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: { fontFamily: font.semibold, fontSize: 24, color: colors.black, textAlign: 'center' },
  input: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    color: 'transparent',
    fontSize: 1,
    opacity: 0.01,
  },
});
