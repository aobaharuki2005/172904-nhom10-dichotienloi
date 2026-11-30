import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import type { ConfigValue } from './admin';
import { WEIGHT_FIELDS, changeSummary, displayValue, initialInputs, parseInputs, sameValue, type ConfigDef } from './configs';

interface Props {
  def: ConfigDef | null;
  current: ConfigValue | undefined;
  loading: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: (value: ConfigValue) => void;
}

/** UC25 · 02 Sửa tham số: ô "Giá trị mới" (ba ô cho trọng số), giá trị hiện tại, tóm tắt cũ → mới, "Hủy" và "Xác nhận". */
export function ConfigSheet({ def, current, loading, error, onClose, onConfirm }: Props) {
  const [inputs, setInputs] = useState<string[]>([]);
  const [fieldError, setFieldError] = useState<string | undefined>();

  useEffect(() => {
    if (def) {
      setInputs(initialInputs(def, current));
      setFieldError(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def?.key]);

  if (!def) return null;
  const parsed = parseInputs(def, inputs);
  const unchanged = parsed.ok && sameValue(def, current, parsed.value);
  const summary = parsed.ok ? changeSummary(def, current, parsed.value) : 'Có hiệu lực cho lần xử lý kế tiếp; chỉ lưu khi mọi giá trị hợp lệ.';
  const setAt = (i: number, v: string) => {
    setInputs((prev) => prev.map((x, idx) => (idx === i ? v : x)));
    setFieldError(undefined);
  };

  return (
    <BottomSheet visible title={def.title} subtitle={`Miền hợp lệ ${def.domain} · ${def.affects}`} onClose={onClose}>
      <View style={styles.body}>
        {error ? <Banner message={error} /> : null}
        {def.kind === 'weights' ? (
          WEIGHT_FIELDS.map((label, i) => (
            <Field
              key={label}
              label={`${label} *`}
              value={inputs[i] ?? ''}
              onChangeText={(v) => setAt(i, v)}
              keyboardType="decimal-pad"
              error={i === 2 ? fieldError : undefined}
              invalid={!!fieldError && i !== 2}
            />
          ))
        ) : (
          <Field
            label="Giá trị mới *"
            value={inputs[0] ?? ''}
            onChangeText={(v) => setAt(0, v)}
            keyboardType={def.kind === 'time' ? 'numbers-and-punctuation' : def.kind === 'decimal' ? 'decimal-pad' : 'number-pad'}
            placeholder={def.kind === 'time' ? 'HH:mm' : undefined}
            hint={`Giá trị hiện tại: ${displayValue(def, current)}`}
            error={fieldError}
          />
        )}
        {def.kind === 'weights' ? <Text style={styles.hint}>{`Giá trị hiện tại: ${displayValue(def, current)}`}</Text> : null}
        <Text style={styles.summary}>{summary}</Text>
        <View style={styles.actions}>
          <View style={styles.half}>
            <Button label="Hủy" variant="secondary" style={styles.cancel} onPress={onClose} />
          </View>
          <View style={styles.half}>
            <Button
              label="Xác nhận"
              loading={loading}
              disabled={unchanged}
              onPress={() => {
                if (!parsed.ok) setFieldError(parsed.error);
                else onConfirm(parsed.value);
              }}
            />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12, paddingHorizontal: 16, paddingTop: 4 },
  hint: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  summary: { fontFamily: font.regular, fontSize: 13, color: '#596166' },
  actions: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  cancel: { backgroundColor: colors.gray.g01 },
});
