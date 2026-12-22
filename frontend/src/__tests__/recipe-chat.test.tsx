import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { api } from '@/api';
import { ApiError } from '@/api/errors';
import RecipeChat from '@/app/recipe-chat';
import { chatInput, type ChatEntry } from '@/features/plan/chat';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useLocalSearchParams: jest.fn(() => ({ servings: '3' })) }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn(() => ({ spaceId: 's1', space: { id: 's1', kind: 'family', name: 'Nhóm Gia đình' } })) }));

const { router } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const reply = (answer: string, recipes: { id: string; name: string }[] = []) => ({ data: { answer, inScope: true, recipes }, status: 200 });
let request: jest.SpyInstance;

async function type(text: string) {
  await fireEvent.changeText(screen.getByLabelText('Câu hỏi'), text);
  await fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
}

beforeEach(async () => {
  jest.clearAllMocks();
  request = jest.spyOn(api, 'request');
  await render(<SafeAreaProvider initialMetrics={metrics}><RecipeChat /></SafeAreaProvider>);
});
afterEach(() => request.mockRestore());

it('chỉ gửi sau khi đồng ý, hỏi tiếp kèm lịch sử và mở công thức được nhắc tới', async () => {
  request.mockResolvedValueOnce(reply('Bạn nấu được Bò kho.', [{ id: 'r1', name: 'Bò kho' }])).mockResolvedValueOnce(reply('Khoảng 90 phút.'));
  await type('Nấu món gì?');
  expect(request).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Đồng ý và gửi' }));
  await screen.findByText('Bạn nấu được Bò kho.');
  expect(request).toHaveBeenCalledWith({
    method: 'POST', path: '/spaces/s1/ai-chat', idempotencyKey: expect.any(String),
    body: { messages: [{ role: 'user', text: 'Nấu món gì?' }], servings: 3 },
  });
  await fireEvent.press(screen.getByText('Xem công thức Bò kho'));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 'r1' } });
  await type('Mất bao lâu?');
  await screen.findByText('Khoảng 90 phút.');
  expect(request.mock.calls[1][0].body.messages).toEqual([
    { role: 'user', text: 'Nấu món gì?' }, { role: 'assistant', text: 'Bạn nấu được Bò kho.' }, { role: 'user', text: 'Mất bao lâu?' },
  ]);
});

it('Hủy giữ câu đang soạn và không gửi', async () => {
  await type('Nấu món gì?');
  await fireEvent.press(screen.getByRole('button', { name: 'Hủy' }));
  expect(request).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Câu hỏi').props.value).toBe('Nấu món gì?');
});

it('lỗi mạng: Thử lại dùng đúng nội dung và khóa cũ', async () => {
  request.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' })).mockResolvedValueOnce(reply('Có cà chua.'));
  await type('Tủ có gì?');
  await fireEvent.press(screen.getByRole('button', { name: 'Đồng ý và gửi' }));
  await screen.findByText(/Không thể kết nối tới máy chủ/);
  await fireEvent.press(screen.getByText('Thử lại'));
  await screen.findByText('Có cà chua.');
  expect(request.mock.calls[1]).toEqual(request.mock.calls[0]);
  expect(screen.getAllByText('Tủ có gì?')).toHaveLength(1);
});

it('hết lượt hoặc AI lỗi có thông báo riêng và bỏ được câu hỏi', async () => {
  request.mockRejectedValueOnce(new ApiError({ kind: 'http', status: 429, message: 'x' }));
  await type('Tủ có gì?');
  await fireEvent.press(screen.getByRole('button', { name: 'Đồng ý và gửi' }));
  await screen.findByText('Đã đạt giới hạn hỏi đáp AI. Vui lòng thử lại sau.');
  await fireEvent.press(screen.getByText('Bỏ câu hỏi'));
  expect(screen.queryByText('Tủ có gì?')).toBeNull();
});

it('chỉ gửi 10 tin gần nhất cùng câu hỏi mới', () => {
  const history: ChatEntry[] = Array.from({ length: 14 }, (_, i) => ({ id: String(i), role: i % 2 ? 'assistant' : 'user', text: `t${i}` }));
  const { messages } = chatInput(history, 'mới');
  expect(messages).toHaveLength(11);
  expect(messages[0].text).toBe('t4');
  expect(messages[10]).toEqual({ role: 'user', text: 'mới' });
});
