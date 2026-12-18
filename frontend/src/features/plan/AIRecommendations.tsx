import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, ApiError, newIdempotencyKey, useSessionStore, type Schemas } from '@/api';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { TextButton } from '@/components/TextButton';
import { failureMessage } from '@/features/shared/messages';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Job = Schemas['AIRecommendationJob'];
type Input = Omit<Schemas['AIRecommendationInput'], 'limit' | 'preferences'>;

type Props = {
  spaceId: string;
  onOpen: (recipeId: string, guide?: true) => void;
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

export function AIRecommendations({ spaceId, input, jobId, draft, onOpen }: Props) {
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
      {draft ? (
        <Field
          label="Bạn muốn ăn món gì?"
          placeholder="Ví dụ: Món ít cay, ưu tiên rau sắp hết hạn"
          value={draft.text}
          onChangeText={draft.onChange}
          maxLength={300}
          multiline
          editable={!waiting}
          hint={draft.text ? `${draft.text.length}/300 ký tự` : 'Tùy chọn · AI sẽ ưu tiên yêu cầu khi chọn món.'}
        />
      ) : null}
      {input ? <Dialog
        visible={confirm}
        title="Gợi ý bằng AI"
        message="Yêu cầu của bạn, tên công thức, tỷ lệ đáp ứng và tên nguyên liệu thiếu hoặc sắp hết hạn sẽ được gửi tới dịch vụ AI bên thứ ba đang được cấu hình (Google Gemini hoặc OpenAI) để xếp hạng món."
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
          {job.items.length === 0 ? <Text style={styles.detail}>Chưa có công thức phù hợp để gợi ý.</Text> : null}
          {job.items.map(({ recipe, reason }) => (
            <View key={recipe.id} style={styles.result}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Gợi ý AI: ${recipe.name}`} accessibilityHint={reason} onPress={() => onOpen(recipe.id)}>
                <Text style={styles.name}>{recipe.name}</Text>
                <Text style={styles.detail}>{reason}</Text>
              </Pressable>
              <TextButton label="Xem cách nấu" accessibilityLabel={`Xem cách nấu: ${recipe.name}`} onPress={() => onOpen(recipe.id, true)} />
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  result: { padding: 12, gap: 4, borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 12 },
  name: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.black },
  detail: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
