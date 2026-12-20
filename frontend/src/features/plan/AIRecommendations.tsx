import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, ApiError, newIdempotencyKey, useSessionStore, type Schemas } from '@/api';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { MediaImage } from '@/components/MediaImage';
import { Pill } from '@/components/Pill';
import { StatusChip } from '@/components/StatusChip';
import { TextButton } from '@/components/TextButton';
import { formatVnd } from '@/features/shared/format';
import { failureMessage } from '@/features/shared/messages';
import { colors } from '@/theme/colors';
import { contentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

import { AI_BUDGET_OPTIONS, AI_PREFERENCE_LIMIT, budgetStatus, expiringChip, referenceCostLabel } from './suggestions';

type Job = Schemas['AIRecommendationJob'];
type Recipe = Schemas['Recipe'];
type Input = Omit<Schemas['AIRecommendationInput'], 'limit' | 'preferences'>;

type Props = {
  spaceId: string;
  onOpen: (recipeId: string, guide?: true) => void;
  onAddMissing: (recipeId: string, servings: number) => void;
  onAddToPlan: (recipe: Recipe) => void;
} & (
  | { input: Input; draft: { text: string; onChange: (text: string) => void }; jobId?: never }
  | { jobId: string; input?: never; draft?: never }
);

function requestMessage(error: Error) {
  if (error instanceof ApiError) {
    if (error.status === 503) return 'Gợi ý AI hiện chưa khả dụng.';
    if (error.status === 429) return 'Đã đạt giới hạn yêu cầu AI. Vui lòng thử lại sau.';
  }
  return failureMessage(error);
}

export function AIRecommendations({ spaceId, input, jobId, draft, onOpen, onAddMissing, onAddToPlan }: Props) {
  const userId = useSessionStore((state) => state.session?.userId);
  const [confirm, setConfirm] = useState(false);
  const [budget, setBudget] = useState(0);
  const pendingRequest = useRef<{ payload: string; key: string } | null>(null);
  const sending = useRef(false);
  const path = `/spaces/${spaceId}/ai-recommendations`;
  const create = useMutation({
    retry: false,
    mutationFn: async ({ body, idempotencyKey }: { body: Schemas['AIRecommendationInput']; idempotencyKey: string }) => (await api.request<Job>({
      method: 'POST', path, body, idempotencyKey,
    })).data,
  });
  const initial = create.data;
  const currentId = jobId ?? initial?.jobId;
  const check = useQuery({
    queryKey: ['ai-recommendation', userId, spaceId, currentId],
    enabled: !!jobId || initial?.status === 'pending',
    queryFn: async ({ signal }) => (await api.request<Job>({ path: `${path}/${currentId}`, signal })).data,
    retry: false,
    refetchInterval: (query) => !query.state.error && (!query.state.data || query.state.data.status === 'pending') ? 2000 : false,
  });

  const textLimit = AI_PREFERENCE_LIMIT;

  async function submit() {
    if (!input || !draft || sending.current) return;
    sending.current = true;
    setConfirm(false);
    const preferences = draft.text.trim().slice(0, AI_PREFERENCE_LIMIT).trim();
    const body = {
      ...input,
      limit: 5,
      ...(budget > 0 ? { budgetPerServing: budget } : {}),
      ...(preferences ? { preferences } : {}),
    };
    const payload = JSON.stringify({ path, body });
    if (pendingRequest.current?.payload !== payload) {
      pendingRequest.current = { payload, key: newIdempotencyKey() };
    }
    try {
      await create.mutateAsync({ body, idempotencyKey: pendingRequest.current.key });
      pendingRequest.current = null;
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'http' && error.status < 500) pendingRequest.current = null;
    } finally {
      sending.current = false;
    }
  }

  const job = check.data ?? initial;
  const waiting = create.isPending || check.isLoading || (job?.status === 'pending' && !check.isError);
  const submittedPreferences = create.variables?.body.preferences;
  const missing = check.error instanceof ApiError && check.error.status === 404;
  const hasCost = job?.status === 'ready' && job.items.some((item) => !!item.recipe.estimatedCost);

  return (
    <View style={styles.section}>
      {draft ? (
        <>
          <Field
            label="Bạn muốn ăn món gì?"
            placeholder="Ví dụ: Món ít cay, ưu tiên rau sắp hết hạn"
            value={draft.text}
            onChangeText={draft.onChange}
            maxLength={textLimit}
            multiline
            editable={!waiting}
            hint={draft.text ? `${draft.text.length}/${textLimit} ký tự` : 'Tùy chọn · AI sẽ ưu tiên yêu cầu khi chọn món.'}
          />
          <View style={styles.budget}>
            <Text style={styles.budgetLabel}>Ngân sách mỗi phần (tùy chọn)</Text>
            <View style={styles.budgetPills}>
              {AI_BUDGET_OPTIONS.map((option) => (
                <Pill
                  key={option.value}
                  label={option.label}
                  selected={budget === option.value}
                  disabled={waiting}
                  onPress={() => setBudget(option.value)}
                />
              ))}
            </View>
          </View>
        </>
      ) : null}
      {input ? <Dialog
        visible={confirm}
        title="Gợi ý bằng AI"
        message="Yêu cầu của bạn cùng thông tin món, gồm tên, nguyên liệu, thời gian nấu, chi phí nguyên liệu ước tính và mức đáp ứng từ tủ lạnh, sẽ được gửi tới Google Gemini hoặc OpenAI để xếp hạng món."
        primaryLabel="Đồng ý và gửi"
        secondaryLabel="Hủy"
        onPrimary={() => void submit()}
        onSecondary={() => setConfirm(false)}
      /> : null}
      {input && !waiting && (!check.isError || missing) ? <Button label={job?.status === 'ready' ? 'Lấy gợi ý AI mới' : 'Gợi ý bằng AI'} variant="secondary" onPress={() => { Keyboard.dismiss(); setConfirm(true); }} /> : null}
      {waiting ? <Text accessibilityLiveRegion="polite" style={styles.detail}>Đang lấy gợi ý AI…</Text> : null}
      {create.error ? <Banner tone="warning" message={requestMessage(create.error)} /> : null}
      {check.isError ? (
        <>
          <Banner tone="warning" message={missing ? 'Gợi ý AI đã hết hạn hoặc bạn không còn quyền xem.' : failureMessage(check.error)} />
          {!missing ? <TextButton label="Kiểm tra lại gợi ý AI" onPress={() => void check.refetch()} /> : null}
        </>
      ) : job?.status === 'failed' ? <Banner tone="warning" message={job.errorCode === 'expired' ? 'Gợi ý AI đã hết hạn.' : 'Không tạo được gợi ý AI. Bạn có thể thử lại.'} /> : null}
      {!check.isError && job?.status === 'ready' ? (
        <>
          <Text accessibilityRole="header" style={styles.name}>Gợi ý từ AI</Text>
          {submittedPreferences ? <Text style={styles.detail}>Theo yêu cầu đã gửi · {submittedPreferences}</Text> : null}
          {job.budgetPerServing ? <Text style={styles.detail}>{`Ngân sách mỗi phần: ${formatVnd(job.budgetPerServing)}`}</Text> : null}
          {hasCost ? <Text style={styles.note}>Chi phí là giá tham khảo theo bảng giá nội bộ, không phải giá thực tế.</Text> : null}
          {job.items.length === 0 ? <Text style={styles.detail}>Chưa có công thức phù hợp để gợi ý.</Text> : null}
          {job.items.map((item) => {
            const { recipe, reason } = item;
            const missingFoods = item.missing ?? [];
            const expiringFoods = item.expiringUsed ?? [];
            const cost = recipe.estimatedCost;
            const budgetLabel = budgetStatus(cost, job.budgetPerServing);
            const servings = job.servings ?? recipe.servings;
            return (
              <View key={recipe.id} style={styles.result}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Gợi ý AI: ${recipe.name}`}
                  accessibilityHint={reason}
                  style={({ pressed }) => [styles.head, pressed && styles.pressed]}
                  onPress={() => onOpen(recipe.id)}
                >
                  <MediaImage objectId={recipe.imageObjectId} iconSize={24} style={styles.thumb} />
                  <View style={styles.resultTexts}>
                    <Text style={styles.name}>{recipe.name}</Text>
                    {recipe.cookMinutes > 0 ? <Text style={styles.meta}>{`${recipe.cookMinutes} phút`}</Text> : null}
                    <Text style={styles.detail}>{reason}</Text>
                  </View>
                  <Icon name="chevronRight" size={20} color={colors.gray.g04} />
                </Pressable>
                <View style={styles.chips}>
                  <StatusChip label={missingFoods.length === 0 ? 'Đủ nguyên liệu' : `Thiếu ${missingFoods.length} nguyên liệu`} tone={missingFoods.length === 0 ? 'green' : 'amber'} />
                  {missingFoods.map((food) => <StatusChip key={`m-${food.foodId}`} label={`Thiếu ${food.name}`} tone="amber" />)}
                  {expiringFoods.map((food) => <StatusChip key={`e-${food.foodId}`} label={expiringChip(food)} tone="amber" />)}
                  {budgetLabel ? <StatusChip label={budgetLabel.label} tone={budgetLabel.tone} /> : null}
                </View>
                {cost ? <Text style={styles.cost}>{referenceCostLabel(cost)}</Text> : null}
                <View style={styles.actions}>
                  {missingFoods.length > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Thêm phần thiếu của ${recipe.name} vào danh sách`}
                      style={[styles.button, styles.filled]}
                      onPress={() => onAddMissing(recipe.id, servings)}
                    >
                      <Text style={styles.buttonText}>Thêm phần thiếu vào danh sách</Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Thêm ${recipe.name} vào lịch`}
                    style={[styles.button, missingFoods.length === 0 ? styles.filled : styles.outlined]}
                    onPress={() => onAddToPlan(recipe)}
                  >
                    <Text style={styles.buttonText}>Thêm vào lịch</Text>
                  </Pressable>
                </View>
                <TextButton label="Xem cách nấu" accessibilityLabel={`Xem cách nấu: ${recipe.name}`} onPress={() => onOpen(recipe.id, true)} />
              </View>
            );
          })}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  budget: { gap: 6 },
  budgetLabel: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.black },
  budgetPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  result: { padding: 12, gap: 8, borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 12, backgroundColor: colors.white },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.72 },
  thumb: { width: 64, height: 60, borderRadius: contentLayout.photoRadius },
  resultTexts: { flex: 1, gap: 2, minWidth: 0 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  detail: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  note: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cost: { fontFamily: font.medium, fontSize: 13, lineHeight: 18, color: colors.green.dark },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { flexGrow: 1, minHeight: contentLayout.touchTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100 },
  filled: { backgroundColor: colors.gray.g01 },
  outlined: { borderWidth: 1, borderColor: colors.green.dark },
  buttonText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.dark, textAlign: 'center' },
});
