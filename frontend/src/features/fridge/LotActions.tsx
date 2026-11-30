import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { isApiError } from '@/api';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { TextButton } from '@/components/TextButton';
import { Icon } from '@/components/Icon';
import { useCatalog } from '@/features/catalog/queries';
import { useActiveSpace } from '@/features/home/queries';
import { formatDate, formatQuantity, parseQuantity } from '@/features/shared/format';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import {
  ADJUST_MSG,
  consumeLot,
  DISCARD_REASONS,
  defaultReason,
  discardLot,
  discardToast,
  expiredLots,
  planUse,
  totalIn,
  usableLots,
  validateDiscard,
  type DiscardReason,
} from './adjust';
import { ChoiceSheet } from './pickers';
import type { Lot } from './fridge';
import { LOCATION_LABEL } from './status';

const OFFLINE = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
const GENERIC = 'Không thể thực hiện thao tác. Vui lòng thử lại.';
const CONFLICT = 'Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục.';

/** Yêu cầu mở: menu của một lô, hoặc "Đã dùng" ở cấp thực phẩm (FEFO). */
export type LotRequest = { kind: 'menu'; lot: Lot } | { kind: 'food-use' };

type Step = 'menu' | 'use' | 'discard' | 'pick' | 'expiredOnly' | null;

interface Props {
  request: LotRequest | null;
  /** Các lô đang hoạt động của cùng thực phẩm (để tính FEFO); chỉ một lô khi mở từ Sắp hết hạn. */
  lots: Lot[];
  foodName: string;
  onClose: () => void;
}

/** UC13 · B, C: menu lô (Sửa, Dùng lô này, Bỏ đi), sheet "Đã dùng" theo FEFO hoặc theo lô, sheet "Bỏ đi" và hộp thoại E03. */
export function LotActions({ request, lots, foodName, onClose }: Props) {
  const catalog = useCatalog().data;
  const { spaceId } = useActiveSpace();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>(null);
  const [target, setTarget] = useState<Lot | null>(null);
  const [fefo, setFefo] = useState(true);
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<DiscardReason>('Hết hạn');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  useEffect(() => {
    setQuantity('');
    setError(null);
    if (!request) {
      setStep(null);
      setTarget(null);
      return;
    }
    if (request.kind === 'menu') {
      setTarget(request.lot);
      setStep('menu');
      return;
    }
    if (usableLots(lots).length === 0 && expiredLots(lots).length > 0) {
      setTarget(expiredLots(lots)[0]);
      setStep('expiredOnly');
      return;
    }
    setFefo(true);
    setTarget(null);
    setStep('use');
  }, [request]);

  const close = () => {
    setStep(null);
    onClose();
  };

  async function refreshAll() {
    await Promise.all([['pantry'], ['pantry-totals'], ['pantry-lots'], ['food-lots'], ['search'], ['expiring-lots'], ['expiring'], ['recipe'], ['suggestions'], ['report']].map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  }

  function fail(e: unknown) {
    if (isApiError(e) && e.isConflict) setConflict(true);
    else setError(isApiError(e) && e.isOffline ? OFFLINE : GENERIC);
  }

  const scope = fefo ? usableLots(lots) : target ? [target] : [];
  const unitId = (fefo ? scope[0] ?? lots[0] : target)?.unitId ?? '';
  const unit = catalog?.units.find((u) => u.id === unitId)?.name ?? '';
  const plan = planUse(quantity, unitId, scope, catalog);
  const total = totalIn(scope, unitId, catalog);

  async function submitUse() {
    if (busy || !spaceId) return;
    const q = parseQuantity(quantity);
    if (!q) {
      setError(ADJUST_MSG.quantity);
      return;
    }
    if (plan.error) {
      setError(plan.error);
      return;
    }
    const lot = fefo ? scope[0] : target;
    if (!lot) return;
    setBusy(true);
    setError(null);
    try {
      await consumeLot(spaceId, lot.id, q, unitId, fefo ? 'fefo' : 'lot');
      await refreshAll();
      useToastStore.getState().show(ADJUST_MSG.saved);
      close();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function submitDiscard() {
    if (busy || !spaceId || !target) return;
    const v = validateDiscard(quantity, target, catalog);
    if (!v.quantity) {
      setError(v.error ?? ADJUST_MSG.quantity);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await discardLot(spaceId, target.id, v.quantity, reason);
      await refreshAll();
      useToastStore.getState().show(discardToast(r));
      close();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  function openDiscard(lot: Lot) {
    setTarget(lot);
    setQuantity(formatQuantity(lot.remainingQuantity));
    setReason(defaultReason(lot));
    setError(null);
    setStep('discard');
  }

  function openUseLot(lot: Lot) {
    setTarget(lot);
    setFefo(false);
    setQuantity('');
    setError(null);
    setStep('use');
  }

  const lotName = (l: Lot) => `Lô HSD ${formatDate(l.expiresOn)}`;
  const targetUnit = target ? (catalog?.units.find((u) => u.id === target.unitId)?.name ?? '') : '';

  return (
    <>
      <BottomSheet visible={step === 'menu' && !!target} title={target ? lotName(target) : ''} subtitle={target ? `${foodName} · ${LOCATION_LABEL[target.storageLocation]}` : undefined} onClose={close}>
        <MenuRow label="Sửa lô" onPress={() => { const id = target?.id; close(); if (id) router.push({ pathname: '/lot-edit', params: { lotId: id } }); }} />
        <MenuRow label="Dùng lô này" onPress={() => target && openUseLot(target)} />
        <MenuRow label="Bỏ đi" danger onPress={() => target && openDiscard(target)} />
      </BottomSheet>

      <BottomSheet
        visible={step === 'use'}
        title={fefo ? `Đã dùng · ${foodName}` : target ? `Dùng lô HSD ${formatDate(target.expiresOn)}` : ''}
        subtitle={fefo ? `Còn ${formatQuantity(total)} ${unit} trong ${scope.length} lô · trừ lô có hạn sớm nhất trước (FEFO)` : `${foodName} · còn ${formatQuantity(total)} ${unit} · chỉ trừ trên lô này`}
        onClose={close}
      >
        <View style={styles.body}>
          <Text style={styles.label}>Lượng sử dụng *</Text>
          <View style={styles.qtyRow}>
            <View style={[styles.qtyBox, error || plan.error ? styles.qtyError : null]}>
              <TextInput
                underlineColorAndroid="transparent"
                accessibilityLabel="Lượng sử dụng"
                keyboardType="decimal-pad"
                value={quantity}
                onChangeText={(t) => { setQuantity(t); setError(null); }}
                style={styles.qtyInput}
              />
            </View>
            <Text style={styles.unit}>{unit}</Text>
            <Pill label="Một nửa" onPress={() => { setQuantity(formatQuantity(Math.round((total / 2) * 100) / 100)); setError(null); }} />
            <Pill label="Hết" onPress={() => { setQuantity(formatQuantity(total)); setError(null); }} />
          </View>
          {plan.error || error ? (
            <View style={styles.errorRow}>
              <Icon name="alert" size={16} color={colors.red.dark} />
              <Text style={styles.errorText}>{plan.error ?? error}</Text>
            </View>
          ) : null}
          {plan.lines.length > 0 ? (
            <View style={styles.preview}>
              <Text style={styles.previewTitle}>{fefo ? 'Sẽ trừ theo FEFO' : 'Chỉ trừ lô đã chọn'}</Text>
              {plan.lines.map((l) => (
                <Text key={l.lotId} style={styles.previewLine}>{`• ${l.text}`}</Text>
              ))}
            </View>
          ) : null}
          {fefo ? (
            lots.length > 1 ? <TextButton label="Chọn lô cụ thể…" style={styles.link} onPress={() => setStep('pick')} /> : null
          ) : (
            lots.length > 1 ? <TextButton label="Dùng theo FEFO" style={styles.link} onPress={() => { setFefo(true); setTarget(null); setQuantity(''); setError(null); }} /> : null
          )}
          <Button label="Xác nhận" loading={busy} onPress={() => void submitUse()} />
        </View>
      </BottomSheet>

      <ChoiceSheet
        visible={step === 'pick'}
        title="Chọn lô"
        options={lots.filter((l) => l.lifecycle === 'active').map((l) => ({ id: l.id, label: `${lotName(l)} · ${formatQuantity(l.remainingQuantity)} ${catalog?.units.find((u) => u.id === l.unitId)?.name ?? ''}`.trim() }))}
        selectedId={target?.id}
        onSelect={(id) => { const lot = lots.find((l) => l.id === id); if (lot) openUseLot(lot); }}
        onClose={() => setStep('use')}
      />

      <BottomSheet
        visible={step === 'discard' && !!target}
        title={`Bỏ đi · ${foodName}`}
        subtitle={target ? `${lotName(target)} · ${target.expiryState === 'expired' ? 'Đã hết hạn · ' : ''}còn ${formatQuantity(target.remainingQuantity)} ${targetUnit}` : undefined}
        onClose={close}
      >
        <View style={styles.body}>
          <Text style={styles.label}>Lượng bỏ đi *</Text>
          <View style={styles.qtyRow}>
            <View style={[styles.qtyBox, error ? styles.qtyError : null]}>
              <TextInput
                underlineColorAndroid="transparent"
                accessibilityLabel="Lượng bỏ đi"
                keyboardType="decimal-pad"
                value={quantity}
                onChangeText={(t) => { setQuantity(t); setError(null); }}
                style={styles.qtyInput}
              />
            </View>
            <Text style={styles.unit}>{targetUnit}</Text>
          </View>
          {error ? (
            <View style={styles.errorRow}>
              <Icon name="alert" size={16} color={colors.red.dark} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          <Text style={styles.label}>Lý do *</Text>
          <View style={styles.reasons}>
            {DISCARD_REASONS.map((r) => (
              <Pressable key={r} accessibilityRole="button" accessibilityLabel={r} accessibilityState={{ selected: reason === r }} style={[styles.reason, reason === r ? styles.reasonOn : styles.reasonOff]} onPress={() => setReason(r)}>
                <Text style={[styles.reasonText, reason === r ? styles.reasonTextOn : null]}>{r}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.hint}>{target?.expiryState === 'expired' ? ADJUST_MSG.discardHint : ADJUST_MSG.discardHintFresh}</Text>
          <Button label="Xác nhận bỏ đi" variant="danger" loading={busy} onPress={() => void submitDiscard()} />
        </View>
      </BottomSheet>

      <Dialog
        visible={step === 'expiredOnly' && !!target}
        title={ADJUST_MSG.expiredOnlyTitle}
        message={target ? ADJUST_MSG.expiredOnlyBody(foodName, target.expiresOn) : ''}
        primaryLabel="Chuyển sang Bỏ đi"
        onPrimary={() => target && openDiscard(target)}
        secondaryLabel="Vẫn dùng lô này"
        onSecondary={() => target && openUseLot(target)}
      />
      <Dialog
        visible={conflict}
        title="Dữ liệu đã thay đổi"
        message={CONFLICT}
        primaryLabel="Tải lại"
        onPrimary={() => {
          setConflict(false);
          void refreshAll();
          close();
        }}
      />
    </>
  );
}

function MenuRow({ label, danger, onPress }: { label: string; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]} onPress={onPress}>
      <Text style={[styles.menuText, danger && styles.menuDanger]}>{label}</Text>
    </Pressable>
  );
}

function Pill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.pill, pressed && styles.pressed]} onPress={onPress}>
      <Text style={styles.pillText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12 },
  label: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.black },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  qtyBox: { width: 100, height: 40, borderRadius: 8, borderWidth: 1, borderColor: colors.gray.g03, paddingHorizontal: 12, justifyContent: 'center' },
  qtyError: { borderColor: colors.red.primary, borderWidth: 1.5 },
  qtyInput: { padding: 0, textAlign: 'right', fontFamily: font.medium, fontSize: 16, color: colors.black },
  unit: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  pill: { height: 36, paddingHorizontal: 16, borderRadius: 100, backgroundColor: colors.gray.g01, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errorText: { flex: 1, fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.red.dark },
  preview: { gap: 4, padding: 12, borderRadius: 12, backgroundColor: colors.gray.g01 },
  previewTitle: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.black },
  previewLine: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  link: { alignSelf: 'flex-start' },
  reasons: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  reason: { height: 36, paddingHorizontal: 16, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  reasonOn: { backgroundColor: colors.green.primary },
  reasonOff: { backgroundColor: colors.gray.g01 },
  reasonText: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  reasonTextOn: { fontFamily: font.semibold, color: colors.white },
  hint: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  menuRow: { height: 52, justifyContent: 'center', paddingHorizontal: 16 },
  pressed: { backgroundColor: colors.gray.g01 },
  menuText: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  menuDanger: { color: colors.red.dark },
});
