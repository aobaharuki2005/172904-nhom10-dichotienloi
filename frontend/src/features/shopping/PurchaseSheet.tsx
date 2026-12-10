import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { formatQuantity, formatVnd, parseQuantity, parseVnd } from '@/features/shared/format';
import { SHOPPING_MSG, type ShoppingItem } from '@/features/shopping/shopping';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

const PRICE_INVALID = 'Đơn giá không hợp lệ: nhập số không âm.';

export interface PurchaseInput {
  actualQuantity: string;
  unitPrice: number | null;
}

interface Props {
  visible: boolean;
  item: ShoppingItem | null;
  unit: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onDone: (input: PurchaseInput) => void;
}

/** Sheet sau khi đánh dấu mua (UC09 · A2): nhập số lượng thực tế và đơn giá, không bắt buộc. */
export function PurchaseSheet({ visible, item, unit, busy, error, onClose, onDone }: Props) {
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [quantityError, setQuantityError] = useState<string | undefined>();
  const [priceError, setPriceError] = useState<string | undefined>();

  useEffect(() => {
    if (!visible || !item) return;
    setQuantity(formatQuantity(item.actualQuantity ?? item.quantity));
    setPrice(item.unitPrice != null ? formatVnd(item.unitPrice).replace(' ₫', '') : '');
    setQuantityError(undefined);
    setPriceError(undefined);
  }, [visible, item?.id]);

  function submit() {
    const actualQuantity = parseQuantity(quantity);
    const priceText = price.trim();
    const unitPrice = priceText ? parseVnd(priceText) : null;
    const qErr = actualQuantity ? undefined : SHOPPING_MSG.quantity;
    const pErr = priceText && unitPrice === null ? PRICE_INVALID : undefined;
    setQuantityError(qErr);
    setPriceError(pErr);
    if (!actualQuantity || pErr) return;
    onDone({ actualQuantity, unitPrice: priceText ? unitPrice : null });
  }

  return (
    <BottomSheet visible={visible} title={item?.name ?? ''} subtitle="Đã đánh dấu mua · nhập thêm nếu cần" onClose={onClose}>
      <View style={styles.body}>
        <View style={styles.quantityRow}>
          <Text style={styles.label}>Số lượng thực tế</Text>
          <View style={styles.quantityControl}>
            <View style={[styles.quantityBox, quantityError ? styles.inputError : null]}>
              <TextInput
                underlineColorAndroid="transparent"
                accessibilityLabel="Số lượng thực tế"
                keyboardType="decimal-pad"
                value={quantity}
                onChangeText={(v) => { setQuantity(v); setQuantityError(undefined); }}
                editable={!busy}
                style={styles.quantityInput}
              />
            </View>
            <Text style={styles.unit}>{unit}</Text>
          </View>
        </View>
        {quantityError ? <Text style={styles.error}>{quantityError}</Text> : null}

        <Field
          label="Đơn giá"
          placeholder="Không bắt buộc"
          keyboardType="number-pad"
          value={price}
          onChangeText={(v) => { setPrice(v); setPriceError(undefined); }}
          editable={!busy}
          error={priceError}
          hint={`Giá cho 1 ${unit || 'đơn vị'}; thành tiền = số lượng × đơn giá.`}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button label="Xong" loading={busy} onPress={submit} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16, paddingHorizontal: 16 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.black },
  quantityControl: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quantityBox: { width: 100, height: 40, borderRadius: 8, borderWidth: 1, borderColor: colors.gray.g03, paddingHorizontal: 12, justifyContent: 'center' },
  quantityInput: { padding: 0, textAlign: 'right', fontFamily: font.medium, fontSize: 16, color: colors.black },
  inputError: { borderColor: colors.red.primary, borderWidth: 1.5 },
  unit: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  error: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.red.dark },
});
