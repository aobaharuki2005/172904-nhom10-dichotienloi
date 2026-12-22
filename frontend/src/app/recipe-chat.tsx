import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { newIdempotencyKey } from '@/api';
import { Banner } from '@/components/Banner';
import { Dialog } from '@/components/Dialog';
import { SubHeader } from '@/components/SubHeader';
import { TextButton } from '@/components/TextButton';
import { useActiveSpace } from '@/features/home/queries';
import { CHAT_SAMPLES, chatErrorMessage, chatInput, MAX_QUESTION, sendChat, type ChatEntry, type ChatInput } from '@/features/plan/chat';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC18 · Hỏi đáp AI trên dữ liệu của không gian đang chọn (AI03). */
export default function RecipeChatScreen() {
  const { servings } = useLocalSearchParams<{ servings?: string }>();
  const { spaceId, space } = useActiveSpace();
  const count = Number(servings);
  const label = space?.kind === 'personal' ? 'Cá nhân' : (space?.name ?? '');
  return <Chat key={spaceId ?? 'none'} spaceId={spaceId ?? undefined} label={label} servings={Number.isInteger(count) && count >= 1 && count <= 20 ? count : undefined} />;
}

function Chat({ spaceId, label, servings }: { spaceId?: string; label: string; servings?: number }) {
  const { bottom } = useSafeAreaInsets();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const sending = useRef(false);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState<{ body: ChatInput; key: string; message: string } | null>(null);

  async function deliver(body: ChatInput, key: string) {
    if (!spaceId || sending.current) return;
    sending.current = true;
    setWaiting(true);
    setFailed(null);
    try {
      const reply = await sendChat(spaceId, body, key);
      setEntries((list) => [...list, { id: `${key}-a`, role: 'assistant', text: reply.answer, recipes: reply.recipes }]);
    } catch (error) {
      setFailed({ body, key, message: chatErrorMessage(error) });
    } finally {
      sending.current = false;
      setWaiting(false);
    }
  }

  function send(question: string) {
    const key = newIdempotencyKey();
    const body = chatInput(entries, question, servings);
    setEntries((list) => [...list, { id: key, role: 'user', text: question }]);
    setDraft('');
    void deliver(body, key);
  }

  function ask(value: string) {
    const question = value.trim();
    if (!question || !spaceId || waiting || failed) return;
    if (agreed) send(question);
    else setAsking(question);
  }

  const blocked = !draft.trim() || !spaceId || waiting || !!failed;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <SubHeader title="Hỏi đáp món ăn" subtitle={`Dữ liệu trong ứng dụng · ${label}`} />
      <ScrollView
        ref={scroller}
        style={styles.list}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}
      >
        <Text style={styles.hint}>Trợ lý chỉ trả lời từ tủ lạnh, công thức, lịch bữa ăn và danh sách mua sắm của không gian này. Câu trả lời do AI tạo, hãy kiểm tra lại khi cần.</Text>
        {entries.length === 0 ? CHAT_SAMPLES.map((sample) => (
          <Pressable key={sample} accessibilityRole="button" accessibilityLabel={sample} style={styles.sample} onPress={() => ask(sample)}>
            <Text style={styles.sampleText}>{sample}</Text>
          </Pressable>
        )) : null}
        {entries.map((entry) => (
          <View key={entry.id} style={[styles.bubble, entry.role === 'user' ? styles.mine : styles.theirs]}>
            <Text selectable style={[styles.text, entry.role === 'user' && styles.mineText]}>{entry.text}</Text>
            {entry.recipes?.map((recipe) => (
              <TextButton
                key={recipe.id}
                label={`Xem công thức ${recipe.name}`}
                onPress={() => router.push({ pathname: '/recipe-detail', params: { id: recipe.id } })}
              />
            ))}
          </View>
        ))}
        {waiting ? <Text accessibilityLiveRegion="polite" style={styles.hint}>Đang trả lời…</Text> : null}
        {failed ? (
          <View style={styles.failure}>
            <Banner tone="warning" message={failed.message} />
            <View style={styles.actions}>
              <TextButton label="Thử lại" onPress={() => void deliver(failed.body, failed.key)} />
              <TextButton
                label="Bỏ câu hỏi"
                onPress={() => {
                  setEntries((list) => list.filter((entry) => entry.id !== failed.key));
                  setFailed(null);
                }}
              />
            </View>
          </View>
        ) : null}
      </ScrollView>
      <View style={[styles.composer, { paddingBottom: bottom + 8 }]}>
        <View style={styles.inputBox}>
          <TextInput
            accessibilityLabel="Câu hỏi"
            value={draft}
            onChangeText={setDraft}
            placeholder="Hỏi về món ăn, tủ lạnh…"
            placeholderTextColor={colors.gray.g04}
            maxLength={MAX_QUESTION}
            multiline
            style={styles.input}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Gửi"
          accessibilityState={{ disabled: blocked }}
          disabled={blocked}
          style={[styles.send, blocked && styles.disabled]}
          onPress={() => ask(draft)}
        >
          <Text style={styles.sendText}>Gửi</Text>
        </Pressable>
      </View>
      <Dialog
        visible={asking !== null}
        title="Hỏi đáp bằng AI"
        message="Câu hỏi cùng dữ liệu tủ lạnh, công thức, lịch bữa ăn và danh sách mua sắm của không gian này sẽ được gửi tới dịch vụ AI bên thứ ba đang được cấu hình (Google Gemini hoặc OpenAI) để trả lời."
        primaryLabel="Đồng ý và gửi"
        secondaryLabel="Hủy"
        onPrimary={() => {
          const question = asking;
          setAsking(null);
          setAgreed(true);
          if (question) send(question);
        }}
        onSecondary={() => setAsking(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  list: { flex: 1 },
  body: { gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  hint: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
  sample: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.gray.g02 },
  sampleText: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colors.green.dark },
  bubble: { maxWidth: '88%', gap: 4, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.green.secondary },
  theirs: { alignSelf: 'flex-start', alignItems: 'flex-start', backgroundColor: colors.gray.g01 },
  text: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: colors.black },
  mineText: { color: colors.white },
  failure: { gap: 4 },
  actions: { flexDirection: 'row', gap: 16 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 16, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.gray.g02, backgroundColor: colors.white },
  inputBox: { flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 22, backgroundColor: colors.gray.g01 },
  input: { maxHeight: 100, padding: 0, fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colors.black },
  send: { height: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 22, backgroundColor: colors.green.secondary },
  sendText: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20, color: colors.white },
  disabled: { opacity: 0.4 },
});
