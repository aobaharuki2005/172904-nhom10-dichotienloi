import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, ApiError, newIdempotencyKey, useSessionStore, type Schemas } from '@/api';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { MediaImage } from '@/components/MediaImage';
import { Pill } from '@/components/Pill';
import { TextButton } from '@/components/TextButton';
import { failureMessage } from '@/features/shared/messages';
import { colors } from '@/theme/colors';
import { contentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

type Job = Schemas['AIRecommendationJob'];
type Input = Omit<Schemas['AIRecommendationInput'], 'limit' | 'preferences'>;

type Props = {
  spaceId: string;
  onOpen: (recipeId: string, guide?: true) => void;
  onReviewIngredients?: (recipe: Job['items'][number]['recipe']) => void;
  onAddToPlan?: (recipe: Job['items'][number]['recipe']) => void;
} & (
  | { input: Input; draft: { text: string; onChange: (text: string) => void }; jobId?: never }
  | { jobId: string; input?: never; draft?: never }
);

const preferences = [
  { label: 'Nấu nhanh', text: 'Gợi ý món nấu trong 20 phút' },
  { label: 'Dùng rau sắp hết hạn', text: 'Ưu tiên món rau có nguyên liệu sắp hết hạn' },
  { label: 'Ít cay', text: 'Ưu tiên món ít cay' },
  { label: 'Có thể mua thêm', text: 'Gợi ý món cầu kỳ hơn, có thể mua thêm vài nguyên liệu nếu thiếu' },
];

function requestMessage(error: Error) {
  if (error instanceof ApiError) {
    if (error.status === 503) return 'Gợi ý AI hiện chưa khả dụng.';
    if (error.status === 429) return 'Đã đạt giới hạn yêu cầu AI. Vui lòng thử lại sau.';
  }
  return failureMessage(error);
}

export function AIRecommendations({ spaceId, input, jobId, draft, onOpen, onAddToPlan, onReviewIngredients }: Props) {
  const userId = useSessionStore((state) => state.session?.userId);
  const [confirm, setConfirm] = useState(false);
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

  async function submit() {
    if (!input || !draft || sending.current) return;
    sending.current = true;
    setConfirm(false);
    const text = draft.text.trim();
    const body = { ...input, limit: 5, ...(text ? { preferences: text } : {}) };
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

  return (
    <View style={styles.section}>
      {draft && input ? (
        <View style={styles.composer}>
          <Field
            label="Bạn muốn ăn món gì?"
            placeholder="Ví dụ: Món ít cay, ưu tiên rau sắp hết hạn"
            value={draft.text}
            onChangeText={draft.onChange}
            maxLength={300}
            multiline
            editable={!waiting}
            hint={draft.text ? `${draft.text.length}/300 ký tự` : 'Có thể để trống để ưu tiên nguyên liệu trong tủ.'}
          />
          <View style={styles.chips}>
            {preferences.map(({ label, text }) => {
              const existing = draft.text.split('; ').map((part) => part.trim()).filter(Boolean);
              const selected = existing.includes(text);
              const next = (selected ? existing.filter((part) => part !== text) : [...existing, text]).join('; ');
              return (
                <Pill
                  key={label}
                  label={label}
                  selected={selected}
                  disabled={waiting || next.length > 300}
                  style={styles.chip}
                  onPress={() => draft.onChange(next)}
                />
              );
            })}
          </View>
          {(!check.isError || missing) ? (
            <Button
              label={job?.status === 'ready' ? 'Lấy gợi ý AI mới' : 'Gợi ý bằng AI'}
              disabled={waiting}
              onPress={() => { Keyboard.dismiss(); setConfirm(true); }}
            />
          ) : null}
        </View>
      ) : null}
      {input ? <Dialog
        visible={confirm}
        title="Gợi ý bằng AI"
        message="Yêu cầu của bạn cùng thông tin món, gồm tên, nguyên liệu, thời gian nấu và mức đáp ứng từ tủ lạnh, sẽ được gửi tới Google Gemini hoặc OpenAI để xếp hạng món."
        primaryLabel="Đồng ý và gửi"
        secondaryLabel="Hủy"
        onPrimary={() => void submit()}
        onSecondary={() => setConfirm(false)}
      /> : null}
      {waiting ? (
        <View style={styles.progress}>
          <ActivityIndicator size="small" color={colors.green.dark} />
          <Text accessibilityLiveRegion="polite" style={[styles.detail, styles.grow]}>Đang lấy gợi ý AI…</Text>
        </View>
      ) : null}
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
          {job.items.length === 0 ? <Text style={styles.detail}>Chưa có công thức phù hợp để gợi ý.</Text> : null}
          {job.items.map(({ recipe, reason }) => (
            <View key={recipe.id} style={styles.result}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Gợi ý AI: ${recipe.name}`}
                accessibilityHint="Mở chi tiết công thức"
                style={styles.recipeHeader}
                onPress={() => onOpen(recipe.id)}
              >
                <MediaImage objectId={recipe.imageObjectId} style={styles.photo} />
                <View style={styles.grow}>
                  <Text style={styles.name}>{recipe.name}</Text>
                  {recipe.cookMinutes > 0 ? <Text style={styles.detail}>{recipe.cookMinutes} phút</Text> : null}
                </View>
              </Pressable>
              <Text style={styles.detail}>{reason}</Text>
              <View style={styles.actions}>
                <TextButton label="Xem cách nấu" accessibilityLabel={`Xem cách nấu: ${recipe.name}`} onPress={() => onOpen(recipe.id, true)} />
                {onReviewIngredients ? (
                  <TextButton label="Kiểm tra nguyên liệu thiếu" accessibilityLabel={`Kiểm tra nguyên liệu thiếu: ${recipe.name}`} onPress={() => onReviewIngredients(recipe)} />
                ) : null}
                {onAddToPlan ? (
                  <TextButton label="Thêm vào lịch" accessibilityLabel={`Thêm món AI vào lịch: ${recipe.name}`} onPress={() => onAddToPlan(recipe)} />
                ) : null}
              </View>
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  composer: { gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.green.light },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: contentLayout.touchTarget, justifyContent: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.green.light },
  recipeHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  photo: { width: 64, height: 58, borderRadius: contentLayout.photoRadius },
  grow: { flex: 1, minWidth: 0 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  result: { padding: 12, gap: 10, borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 12 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  detail: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
