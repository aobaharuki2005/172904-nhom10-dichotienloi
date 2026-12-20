import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, ApiError, newIdempotencyKey, useSessionStore, type Schemas } from '@/api';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Field';
import { MediaImage } from '@/components/MediaImage';
import { Pill } from '@/components/Pill';
import { StatusChip } from '@/components/StatusChip';
import { unitName, useCatalog, useFoodDirectory } from '@/features/catalog/queries';
import { MissingSheet } from '@/features/recipes/MissingSheet';
import { createRecipe, ingredientViews, missingCount } from '@/features/recipes/recipes';
import { formatDate, formatQuantity } from '@/features/shared/format';
import { TextButton } from '@/components/TextButton';
import { failureMessage } from '@/features/shared/messages';
import { colors } from '@/theme/colors';
import { contentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

import { AddToPlanSheet } from './AddToPlanSheet';
import { MEAL_SLOT_LABEL } from './plan';

type Job = Schemas['AIRecommendationJob'];
type Input = Omit<Schemas['AIRecommendationInput'], 'limit' | 'preferences'>;

type Props = {
  spaceId: string;
  onOpen: (recipeId: string, guide?: true) => void;
  onActivateSpace?: () => void;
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
    if (error.status === 429 && error.code === 2003) return 'Đã hết lượt gợi ý AI hôm nay. Bạn vẫn có thể xem gợi ý từ tủ lạnh.';
  }
  return failureMessage(error);
}

export function AIRecommendations({ spaceId, input, jobId, draft, onOpen, onActivateSpace }: Props) {
  const userId = useSessionStore((state) => state.session?.userId);
  const [confirm, setConfirm] = useState(false);
  const [ingredientRecipe, setIngredientRecipe] = useState<Job['items'][number]['recipe'] | null>(null);
  const [planRecipe, setPlanRecipe] = useState<Job['items'][number]['recipe'] | null>(null);
  const catalog = useCatalog().data;
  const queryClient = useQueryClient();
  const [savedRecipe, setSavedRecipe] = useState<{ job: string; id: string }>();
  const [draftError, setDraftError] = useState<string>();
  const saving = useRef(false);
  const [savingDraft, setSavingDraft] = useState(false);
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
  const directory = useFoodDirectory(ingredientRecipe || job?.draft ? spaceId : null).data;

  async function saveDraft() {
    if (!job?.draft || saving.current) return;
    saving.current = true;
    setSavingDraft(true);
    setDraftError(undefined);
    try {
      const recipe = await createRecipe(spaceId, job.draft.recipe, job.jobId);
      setSavedRecipe({ job: job.jobId, id: recipe.id });
      void queryClient.invalidateQueries({ queryKey: ['recipes', spaceId] });
    } catch (error) {
      setDraftError(failureMessage(error));
    } finally {
      saving.current = false;
      setSavingDraft(false);
    }
  }

  const waiting = create.isPending || check.isLoading || (job?.status === 'pending' && !check.isError);
  const context = job?.context ?? create.variables?.body;
  const contextLabel = context ? [
    context.date ? formatDate(context.date) : '',
    context.mealSlot ? MEAL_SLOT_LABEL[context.mealSlot] : '',
    `${context.servings} khẩu phần`,
  ].filter(Boolean).join(' · ') : '';
  const submittedPreferences = context?.preferences;
  const resume = (setRecipe: typeof setPlanRecipe, recipe: Job['items'][number]['recipe']) => {
    onActivateSpace?.();
    setRecipe(recipe);
  };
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
        message="Yêu cầu của bạn, tên và lượng nguyên liệu hiện có, hạn dùng gần nhất cùng thông tin công thức ứng viên sẽ được gửi đến nhà cung cấp AI để gợi ý món."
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
          {contextLabel ? <Text style={styles.detail}>{contextLabel}</Text> : null}
          {submittedPreferences ? <Text style={styles.detail}>Theo yêu cầu đã gửi · {submittedPreferences}</Text> : null}
          {job.items.length === 0 && !job.draft ? <Text style={styles.detail}>Chưa có công thức phù hợp để gợi ý.</Text> : null}
          {job.draft ? (
            <View style={styles.result}>
              <StatusChip label="Công thức mới từ AI" tone="green" />
              <Text style={styles.name}>{job.draft.recipe.name}</Text>
              <Text style={styles.detail}>{job.draft.recipe.cookMinutes} phút · {job.draft.recipe.servings} khẩu phần</Text>
              <Text style={styles.detail}>{job.draft.reason}</Text>
              <Text style={styles.name}>Nguyên liệu</Text>
              {job.draft.recipe.ingredients.map((line) => (
                <Text key={line.foodId} style={styles.detail}>
                  {directory?.[line.foodId]?.name ?? 'Nguyên liệu trong tủ'} · {formatQuantity(Number(line.quantity))} {unitName(catalog, line.unitId)}
                </Text>
              ))}
              <Text style={styles.name}>Cách làm</Text>
              {job.draft.recipe.steps?.map((step, index) => <Text key={index} style={styles.detail}>{index + 1}. {step}</Text>)}
              {draftError ? <Banner tone="warning" message={draftError} /> : null}
              {savedRecipe?.job === job.jobId ? (
                <Button label="Mở công thức đã lưu" onPress={() => onOpen(savedRecipe.id, true)} />
              ) : (
                <Button label="Lưu công thức" loading={savingDraft} onPress={() => void saveDraft()} />
              )}
            </View>
          ) : null}
          {job.items.map(({ recipe, reason }) => {
            const views = ingredientViews(recipe, catalog);
            const shortage = missingCount(views);
            const complete = views.some((view) => !view.optional) && views.every((view) => view.optional || view.state === 'enough');
            return (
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
                {shortage > 0 ? <StatusChip label={`Thiếu ${shortage} nguyên liệu`} tone="amber" /> : complete ? <StatusChip label="Đủ nguyên liệu" tone="green" /> : null}
                <Text style={styles.detail}>{reason}</Text>
                <View style={styles.actions}>
                  <TextButton label="Xem cách nấu" accessibilityLabel={`Xem cách nấu: ${recipe.name}`} onPress={() => onOpen(recipe.id, true)} />
                  <TextButton label="Kiểm tra nguyên liệu thiếu" accessibilityLabel={`Kiểm tra nguyên liệu thiếu: ${recipe.name}`} onPress={() => resume(setIngredientRecipe, recipe)} />
                  <TextButton label="Thêm vào lịch" accessibilityLabel={`Thêm món AI vào lịch: ${recipe.name}`} onPress={() => resume(setPlanRecipe, recipe)} />
                </View>
              </View>
            );
          })}
        </>
      ) : null}
      {ingredientRecipe ? (
        <MissingSheet
          visible
          recipe={ingredientRecipe}
          servings={context?.servings ?? ingredientRecipe.servings}
          names={Object.fromEntries(Object.entries(directory ?? {}).map(([id, food]) => [id, food.name]))}
          allowPantryImport
          onClose={() => setIngredientRecipe(null)}
        />
      ) : null}
      {planRecipe ? (
        <AddToPlanSheet
          visible
          recipe={planRecipe}
          initial={{ date: context?.date, mealSlot: context?.mealSlot, servings: context?.servings }}
          onClose={() => setPlanRecipe(null)}
        />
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
