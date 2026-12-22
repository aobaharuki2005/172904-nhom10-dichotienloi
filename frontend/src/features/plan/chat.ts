import { api, ApiError, type Schemas } from '@/api';
import { failureMessage } from '@/features/shared/messages';

export type ChatReply = Schemas['AIChatReply'];
export type ChatInput = Schemas['AIChatInput'];

export interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recipes?: ChatReply['recipes'];
}

export const MAX_QUESTION = 500;
const MAX_HISTORY = 10;

export const CHAT_SAMPLES = [
  'Tủ lạnh còn những gì sắp hết hạn?',
  'Tối nay nấu được món nào đủ nguyên liệu?',
  'Tuần này đã lên lịch những món gì?',
];

/** Nội dung gửi AI03: tối đa 10 tin gần nhất và câu hỏi mới ở cuối. */
export function chatInput(history: ChatEntry[], question: string, servings?: number): ChatInput {
  const recent = history.slice(-MAX_HISTORY).map(({ role, text }) => ({ role, text }));
  return { messages: [...recent, { role: 'user', text: question }], ...(servings ? { servings } : {}) };
}

export async function sendChat(spaceId: string, body: ChatInput, idempotencyKey: string): Promise<ChatReply> {
  return (await api.request<ChatReply>({ method: 'POST', path: `/spaces/${spaceId}/ai-chat`, body, idempotencyKey })).data;
}

export function chatErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 503) return 'Trợ lý AI hiện chưa trả lời được. Vui lòng thử lại sau.';
    if (error.status === 429) return 'Đã đạt giới hạn hỏi đáp AI. Vui lòng thử lại sau.';
  }
  return failureMessage(error);
}
