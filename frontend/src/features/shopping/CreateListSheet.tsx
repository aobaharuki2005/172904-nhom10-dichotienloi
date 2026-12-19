import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { isApiError } from '@/api';
import { Banner } from '@/components/Banner';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { TextButton } from '@/components/TextButton';
import { useActiveSpace } from '@/features/home/queries';
import { formatDate, parseDate, todayVn } from '@/features/shared/format';
import { createList, validateListInput } from '@/features/shopping/shopping';
import { colors } from '@/theme/colors';

export const OFFLINE_MSG = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
const GENERIC_MSG = 'Không thể thực hiện thao tác. Vui lòng thử lại.';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Id danh sách hoàn tất gần nhất để tạo từ danh sách cũ; null thì ẩn liên kết. */
  copySourceId: string | null;
}

/** UC08 · 02 Tạo danh sách: kiểm tra BR08 phía máy khách rồi tạo, hoặc chuyển sang sao chép từ danh sách cũ. */
export function CreateListSheet({ visible, onClose, copySourceId }: Props) {
  const queryClient = useQueryClient();
  const { spaceId } = useActiveSpace();
  const [name, setName] = useState('');
  const [dateText, setDateText] = useState(() => formatDate(todayVn()));
  const [errors, setErrors] = useState<{ name?: string; date?: string }>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function reset() {
    setName('');
    setDateText(formatDate(todayVn()));
    setErrors({});
    setBanner(null);
  }

  function close() {
    reset();
    onClose();
  }

  async function submit() {
    if (busy) return;
    const plannedDate = parseDate(dateText);
    const next = validateListInput(name, plannedDate, todayVn());
    setErrors(next);
    setBanner(null);
    if (next.name || next.date || !plannedDate || !spaceId) return;
    setBusy(true);
    try {
      const created = await createList(spaceId, { name: name.trim(), plannedDate });
      await queryClient.invalidateQueries({ queryKey: ['shopping-lists', spaceId] });
      reset();
      onClose();
      router.push({ pathname: '/shopping-list', params: { id: created.id } });
    } catch (e) {
      setBanner(isApiError(e) && e.isOffline ? OFFLINE_MSG : GENERIC_MSG);
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet visible={visible} title="Tạo danh sách mới" onClose={close}>
      <View style={styles.body}>
        {banner ? <Banner message={banner} /> : null}
        <View style={styles.field}>
          <Field
            label="Tên danh sách *"
            value={name}
            onChangeText={(v) => {
              setName(v);
              setErrors((e) => ({ ...e, name: undefined }));
              setBanner(null);
            }}
            error={errors.name}
          />
          <Text style={styles.counter}>{`${name.length}/100`}</Text>
        </View>
        <Field
          label="Dự kiến mua *"
          value={dateText}
          onChangeText={(v) => {
            setDateText(v);
            setErrors((e) => ({ ...e, date: undefined }));
            setBanner(null);
          }}
          keyboardType="numbers-and-punctuation"
          error={errors.date}
          trailing={<Icon name="calendar" size={20} color={colors.gray.g04} />}
        />
        <Button label="Tạo" loading={busy} onPress={() => void submit()} />
        {copySourceId ? (
          <TextButton
            label="Hoặc tạo từ danh sách cũ ›"
            style={styles.copyLink}
            onPress={() => {
              close();
              router.push({ pathname: '/shopping-copy', params: { sourceId: copySourceId } });
            }}
          />
        ) : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 16 },
  field: { gap: 4 },
  counter: { alignSelf: 'flex-end', fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  copyLink: { alignSelf: 'center' },
});
