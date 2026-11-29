import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { formatDate, parseDate, todayVn } from '@/features/shared/format';
import { validateListInput, type ShoppingList } from '@/features/shopping/shopping';

export type EditMode = 'name' | 'date';

interface Props {
  mode: EditMode | null;
  list: ShoppingList;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (patch: { name?: string; plannedDate?: string }) => void;
}

/** Sheet đổi tên hoặc đổi ngày dự kiến mua (UC08-A); kiểm tra theo BR08 trước khi gửi. */
export function EditListSheet({ mode, list, busy, error, onClose, onSubmit }: Props) {
  const [name, setName] = useState(list.name);
  const [date, setDate] = useState(formatDate(list.plannedDate));
  const [fieldError, setFieldError] = useState<string | undefined>();

  function save() {
    if (!mode) return;
    if (mode === 'name') {
      const errors = validateListInput(name, list.plannedDate, todayVn());
      if (errors.name) return setFieldError(errors.name);
      setFieldError(undefined);
      onSubmit({ name: name.trim() });
      return;
    }
    const iso = parseDate(date);
    const errors = validateListInput(list.name, iso, todayVn());
    if (errors.date) return setFieldError(errors.date);
    setFieldError(undefined);
    onSubmit({ plannedDate: iso! });
  }

  const title = mode === 'date' ? 'Đổi ngày dự kiến mua' : 'Đổi tên danh sách';
  return (
    <BottomSheet visible={mode !== null} title={title} subtitle={list.name} onClose={onClose}>
      <View style={styles.body}>
        {error ? <Banner message={error} /> : null}
        {mode === 'date' ? (
          <Field label="Dự kiến mua *" value={date} onChangeText={(t) => { setDate(t); setFieldError(undefined); }} placeholder="dd/MM/yyyy" keyboardType="numbers-and-punctuation" error={fieldError} />
        ) : (
          <Field label="Tên danh sách *" value={name} onChangeText={(t) => { setName(t); setFieldError(undefined); }} maxLength={120} error={fieldError} />
        )}
        <Button label="Lưu" loading={busy} onPress={save} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 16, paddingTop: 8 },
});
