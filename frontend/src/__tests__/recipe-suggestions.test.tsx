import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AIRecommendationScreen from '@/app/ai-recommendation';
import RecipeSuggestions from '@/app/recipe-suggestions';
import { ApiError } from '@/api/errors';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useLocalSearchParams: jest.fn(), useFocusEffect: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/groups/queries', () => ({ useSpaceDetail: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ useFoodDirectory: jest.fn(), useCatalog: jest.fn() }));
jest.mock('@/features/recipes/queries', () => ({ useRecipes: jest.fn() }));
jest.mock('@/features/plan/queries', () => ({ useSuggestions: jest.fn() }));
jest.mock('@/features/plan/AddToPlanSheet', () => {
  const { Text } = require('react-native');
  const React = require('react');
  return { AddToPlanSheet: ({ visible, recipe }: any) => (visible ? React.createElement(Text, null, `PLAN:${recipe?.name}`) : null) };
});
jest.mock('@/features/recipes/MissingSheet', () => {
  const { Text } = require('react-native');
  const React = require('react');
  return { MissingSheet: ({ recipe, servings }: any) => React.createElement(Text, null, `MISSING:${recipe.name}:${servings}`) };
});
jest.mock('@/features/recipes/recipes', () => ({ ...jest.requireActual('@/features/recipes/recipes'), fetchRecipe: jest.fn() }));

const { router, useLocalSearchParams } = jest.requireMock('expo-router');
const pq = jest.requireMock('@/features/plan/queries');
const rq = jest.requireMock('@/features/recipes/queries');
const rc = jest.requireMock('@/features/recipes/recipes');
const home = jest.requireMock('@/features/home/queries');
const groups = jest.requireMock('@/features/groups/queries');
const cq = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const rec = (id: string, name: string, cookMinutes = 30, estimatedCost?: { total: number; perServing: number; pricedLines: number; totalLines: number; source: string }) => ({ id, name, cookMinutes, servings: 2, mealSlot: 'dinner', ingredients: [{ foodId: 'f1', unitId: 'u-g', quantity: 100, optional: false }], imageObjectId: '', ...(estimatedCost ? { estimatedCost } : {}) });
const result = (fallback: string, items: any[]) => ({ data: { items, meta: { fallback, theta: 0.6 } }, isLoading: false, isError: false, refetch: jest.fn() });
const normal = [
  { recipe: rec('r1', 'Canh chua cá lóc', 30, { total: 90000, perServing: 30000, pricedLines: 3, totalLines: 4, source: 'reference-vn-market' }), missing: [{ foodId: 'm', name: 'Me' }], expiringUsed: [{ foodId: 'c', name: 'Cá lóc', daysLeft: 1 }, { foodId: 'd', name: 'Cà chua' }] },
  { recipe: rec('r2', 'Trứng xào cà chua', 15), missing: [], expiringUsed: [] },
];

async function setup() {
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } } })}><RecipeSuggestions /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useLocalSearchParams.mockReturnValue({});
  home.useActiveSpace.mockReturnValue({ spaceId: 's1', space: { id: 's1', kind: 'family', name: 'Nhóm Gia đình' } });
  groups.useSpaceDetail.mockReturnValue({ data: { members: [{}, {}, {}] } });
  cq.useCatalog.mockReturnValue({ data: undefined });
  cq.useFoodDirectory.mockReturnValue({ data: { f1: { id: 'f1', name: 'Cá basa' } } });
  rq.useRecipes.mockReturnValue({ data: [] });
  pq.useSuggestions.mockReturnValue(result('none', normal));
});

describe('UC18 · 02 Gợi ý món ăn', () => {
  it('thẻ món: nhãn Đủ/Thiếu, chip thực phẩm sắp hết hạn, nhãn bộ lọc mặc định', async () => {
    await setup();
    expect(screen.getByText('Từ thực phẩm sẵn có · Nhóm Gia đình')).toBeTruthy();
    expect(screen.getByText('Tất cả bữa · 3 khẩu phần')).toBeTruthy();
    expect(screen.getByText('Thiếu 1 nguyên liệu')).toBeTruthy();
    expect(screen.getByText('Cá lóc · Còn 1 ngày')).toBeTruthy();
    expect(screen.getByText('Cà chua · Hết hạn hôm nay')).toBeTruthy();
    expect(screen.getByText('30 phút · Dùng cá lóc, cà chua')).toBeTruthy();
    expect(screen.getByText('Đủ nguyên liệu')).toBeTruthy();
    expect(screen.getByText('Chi phí tham khảo: 30.000 ₫/phần · 3/4 nguyên liệu có giá')).toBeTruthy();
  });

  it('"Thêm vào lịch" mở sheet UC18 · 03 và "Xem công thức" mở chi tiết', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm Canh chua cá lóc vào lịch' }));
    expect(screen.getByText('PLAN:Canh chua cá lóc')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xem công thức Trứng xào cà chua' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 'r2' } });
  });

  it('bộ lọc: chọn Tối và khẩu phần 4 rồi Áp dụng gọi lại M05 với tham số mới', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Bạn muốn ăn món gì?'), 'Món ít cay');
    await fireEvent.press(screen.getByRole('button', { name: 'Tất cả bữa · 3 khẩu phần' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tối' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng khẩu phần' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(pq.useSuggestions).toHaveBeenLastCalledWith({ mealSlot: 'dinner', servings: 4 });
    expect(screen.getByText('Bữa tối · 4 khẩu phần')).toBeTruthy();
    expect(screen.getByDisplayValue('Món ít cay')).toBeTruthy();
  });

  it('mở từ ô bữa: lọc sẵn theo bữa và ngày truyền vào', async () => {
    useLocalSearchParams.mockReturnValue({ date: '2025-12-12', mealSlot: 'lunch' });
    await setup();
    expect(pq.useSuggestions).toHaveBeenCalledWith({ mealSlot: 'lunch', servings: 3, date: '2025-12-12' });
  });

  it('E02 (MSG31): banner, chip tên món thiếu duy nhất và "Thêm phần thiếu vào danh sách" mở MissingSheet', async () => {
    pq.useSuggestions.mockReturnValue(result('below_threshold', [{ recipe: rec('r2', 'Trứng xào cà chua', 15), missing: [{ foodId: 'c', name: 'Cà chua' }], expiringUsed: [] }]));
    rc.fetchRecipe.mockResolvedValue({ ...rec('r2', 'Trứng xào cà chua'), comparison: [] });
    await setup();
    expect(screen.getByText('Chưa có món nào phù hợp với thực phẩm hiện có. Dưới đây là các món gần đủ nguyên liệu nhất.')).toBeTruthy();
    expect(screen.getByText('Thiếu 1 nguyên liệu: Cà chua')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm phần thiếu của Trứng xào cà chua vào danh sách' }));
    await screen.findByText('MISSING:Trứng xào cà chua:3');
    expect(rc.fetchRecipe).toHaveBeenCalledWith('s1', 'r2', 3);
  });

  it('E01: tủ trống hiện câu nhắc, "Thêm thực phẩm" và công thức mẫu phổ biến', async () => {
    pq.useSuggestions.mockReturnValue(result('empty_pantry', []));
    rq.useRecipes.mockReturnValue({ data: [rec('t1', 'Cá kho', 45)] });
    await setup();
    expect(screen.getByText('Tủ lạnh đang trống. Thêm thực phẩm để nhận gợi ý phù hợp hơn.')).toBeTruthy();
    expect(screen.getByText('Công thức mẫu phổ biến')).toBeTruthy();
    expect(screen.getByText('45 phút · Cá basa')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm thực phẩm' }));
    expect(router.push).toHaveBeenCalledWith('/pantry-add');
    await fireEvent.press(screen.getByRole('button', { name: 'Cá kho' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 't1' } });
  });

  it('E01: chưa có công thức mẫu thì báo thay vì để trống', async () => {
    pq.useSuggestions.mockReturnValue(result('empty_pantry', []));
    await setup();
    expect(screen.getByText('Chưa có công thức mẫu nào.')).toBeTruthy();
  });

  it('mất kết nối hiện MSG33 kèm Thử lại; khẩu phần không tính được hiện chữ riêng', async () => {
    const refetch = jest.fn();
    pq.useSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: true, error: new ApiError({ kind: 'network', message: 'x' }), refetch });
    await setup();
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Thử lại'));
    expect(refetch).toHaveBeenCalled();
  });

  it('khẩu phần không biểu diễn chính xác (400 mã 2002)', async () => {
    pq.useSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: true, error: new ApiError({ kind: 'http', status: 400, code: 2002, message: 'x' }), refetch: jest.fn() });
    await setup();
    expect(screen.getByText('Số khẩu phần này không tính được chính xác cho một số công thức. Hãy chọn số khẩu phần khác.')).toBeTruthy();
  });
});

it('chỉ gửi yêu cầu AI sau khi đồng ý và mở công thức được AI đề xuất', async () => {
  const { api } = jest.requireActual('@/api');
  const request = jest.spyOn(api, 'request').mockImplementation(async (opts: any) => ({
    data: opts.method === 'POST'
      ? { jobId: 'j1', status: 'pending', items: [] }
      : { jobId: 'j1', status: 'ready', items: [{ recipe: rec('r2', 'Trứng xào cà chua'), reason: 'Có đủ nguyên liệu.' }] },
  }));
  try {
    await setup();
    expect(request).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Bạn muốn ăn món gì?'), '  Món ít cay, ưu tiên cà chua.  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Nấu nhanh' }));
    expect(screen.getByLabelText('Bạn muốn ăn món gì?').props.value).toBe('Món ít cay, ưu tiên cà chua.; Gợi ý món nấu trong 20 phút');
    await fireEvent.press(screen.getByRole('button', { name: 'Nấu nhanh' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Gợi ý bằng AI' }));
    expect(request).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Đồng ý và gửi' }));
    expect(request).toHaveBeenCalledWith({
      method: 'POST', path: '/spaces/s1/ai-recommendations',
      body: { servings: 3, limit: 5, preferences: 'Món ít cay, ưu tiên cà chua.' }, idempotencyKey: expect.any(String),
    });
    await screen.findByText('Có đủ nguyên liệu.');
    await fireEvent.changeText(screen.getByLabelText('Bạn muốn ăn món gì?'), 'Món chay');
    expect(screen.getByText('Theo yêu cầu đã gửi · Món ít cay, ưu tiên cà chua.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Gợi ý AI: Trứng xào cà chua' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe-detail', params: { id: 'r2' } });
    await fireEvent.press(screen.getByRole('button', { name: 'Xem cách nấu: Trứng xào cà chua' }));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/recipe-detail', params: { id: 'r2', guide: '1' } });
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm món AI Trứng xào cà chua vào lịch' }));
    expect(screen.getByText('PLAN:Trứng xào cà chua')).toBeTruthy();
  } finally {
    request.mockRestore();
  }
});

it('tạo khóa mới khi sửa yêu cầu món sau lỗi mạng', async () => {
  const { api } = jest.requireActual('@/api');
  const request = jest.spyOn(api, 'request')
    .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'offline' }))
    .mockResolvedValueOnce({ data: { jobId: 'j2', status: 'ready', items: [] } });
  try {
    await setup();
    for (const text of ['Món ít cay', 'Món chay']) {
      await fireEvent.changeText(screen.getByLabelText('Bạn muốn ăn món gì?'), text);
      await fireEvent.press(screen.getByRole('button', { name: 'Gợi ý bằng AI' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Đồng ý và gửi' }));
      if (text === 'Món ít cay') await screen.findByText(/Không thể kết nối tới máy chủ/);
    }
    await screen.findByText('Chưa có công thức phù hợp để gợi ý.');
    const [first, second] = request.mock.calls.map(([options]) => options as { idempotencyKey: string });
    expect(second).toMatchObject({ body: { preferences: 'Món chay' } });
    expect(second.idempotencyKey).not.toBe(first.idempotencyKey);
  } finally {
    request.mockRestore();
  }
});

it('thử lại lỗi mạng khi tạo job bằng cùng khóa idempotency', async () => {
  const { api } = jest.requireActual('@/api');
  const request = jest.spyOn(api, 'request')
    .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'offline' }))
    .mockResolvedValueOnce({ data: { jobId: 'j1', status: 'ready', items: [] } });
  try {
    await setup();
    for (let attempt = 0; attempt < 2; attempt++) {
      await fireEvent.press(screen.getByRole('button', { name: 'Gợi ý bằng AI' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Đồng ý và gửi' }));
      if (attempt === 0) await screen.findByText(/Không thể kết nối tới máy chủ/);
    }
    await screen.findByText('Chưa có công thức phù hợp để gợi ý.');
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1]).toEqual(request.mock.calls[0]);
  } finally {
    request.mockRestore();
  }
});

it('máy chủ thiếu cấu hình AI vẫn hiển thị các món gợi ý theo tồn kho', async () => {
  const { api } = jest.requireActual('@/api');
  const request = jest.spyOn(api, 'request').mockRejectedValue(
    new ApiError({ kind: 'http', status: 503, message: 'unavailable' }),
  );
  try {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Gợi ý bằng AI' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Đồng ý và gửi' }));
    await screen.findByText('Gợi ý AI hiện chưa khả dụng.');
    expect(screen.getByRole('button', { name: 'Xem công thức Trứng xào cà chua' })).toBeTruthy();
    expect(request).toHaveBeenCalledTimes(1);
  } finally {
    request.mockRestore();
  }
});

it('ngân sách gửi kèm yêu cầu, thẻ AI hiện chi phí tham khảo và thao tác thêm phần thiếu/lịch', async () => {
  pq.useSuggestions.mockReturnValue(result('none', [normal[1]]));
  const ready = {
    jobId: 'j1',
    status: 'ready',
    servings: 3,
    budgetPerServing: 50000,
    items: [
      {
        recipe: { ...rec('r1', 'Canh chua cá lóc'), estimatedCost: { total: 105000, perServing: 35000, pricedLines: 4, totalLines: 5, source: 'reference-vn-market' } },
        reason: 'Tận dụng cá lóc sắp hết hạn.',
        missing: [{ foodId: 'me', name: 'Me' }],
        expiringUsed: [{ foodId: 'c', name: 'Cá lóc', daysLeft: 1 }],
      },
      {
        recipe: { ...rec('r2', 'Trứng xào cà chua', 15), estimatedCost: { total: 45000, perServing: 15000, pricedLines: 2, totalLines: 2, source: 'reference-vn-market' } },
        reason: 'Đủ nguyên liệu, nấu nhanh.',
        missing: [],
        expiringUsed: [],
      },
    ],
  };
  const { api } = jest.requireActual('@/api');
  const request = jest.spyOn(api, 'request').mockResolvedValue({ data: ready });
  rc.fetchRecipe.mockResolvedValue({ ...rec('r1', 'Canh chua cá lóc'), comparison: [] });
  try {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Bạn muốn ăn món gì?'), 'Món chay');
    await fireEvent.press(screen.getByRole('button', { name: '50.000 ₫' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Gợi ý bằng AI' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Đồng ý và gửi' }));
    expect(request).toHaveBeenCalledWith({
      method: 'POST', path: '/spaces/s1/ai-recommendations',
      body: { servings: 3, limit: 5, budgetPerServing: 50000, preferences: 'Món chay' }, idempotencyKey: expect.any(String),
    });
    await screen.findByText('Tận dụng cá lóc sắp hết hạn.');
    expect(screen.getByText('Theo yêu cầu đã gửi · Món chay')).toBeTruthy();
    expect(screen.getByText('Ngân sách mỗi phần: 50.000 ₫')).toBeTruthy();
    expect(screen.getByText('Chi phí là giá tham khảo theo bảng giá nội bộ, không phải giá thực tế.')).toBeTruthy();
    expect(screen.getByText('Thiếu 1 nguyên liệu')).toBeTruthy();
    expect(screen.getByText('Thiếu Me')).toBeTruthy();
    expect(screen.getByText('Cá lóc · Còn 1 ngày')).toBeTruthy();
    expect(screen.getAllByText('Đủ nguyên liệu')).toHaveLength(2);
    expect(screen.getByText('Chi phí tham khảo: 35.000 ₫/phần · 4/5 nguyên liệu có giá')).toBeTruthy();
    expect(screen.getByText('Chi phí tham khảo: 15.000 ₫/phần')).toBeTruthy();
    expect(screen.getByText('Trong ngân sách theo 4/5 nguyên liệu có giá')).toBeTruthy();
    expect(screen.getByText('Trong ngân sách 50.000 ₫/phần')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Thêm phần thiếu của món AI Trứng xào cà chua vào danh sách' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm phần thiếu của món AI Canh chua cá lóc vào danh sách' }));
    await screen.findByText('MISSING:Canh chua cá lóc:3');
    expect(rc.fetchRecipe).toHaveBeenCalledWith('s1', 'r1', 3);
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm món AI Canh chua cá lóc vào lịch' }));
    expect(screen.getByText('PLAN:Canh chua cá lóc')).toBeTruthy();
  } finally {
    request.mockRestore();
  }
});

it('liên kết hộp thư hiển thị đầy đủ thẻ AI và mở được thêm phần thiếu/lịch', async () => {
  useLocalSearchParams.mockReturnValue({ spaceId: 's1', jobId: 'j1' });
  const ready = {
    jobId: 'j1',
    status: 'ready',
    servings: 3,
    budgetPerServing: 25000,
    items: [{
      recipe: { ...rec('r1', 'Canh chua cá lóc'), estimatedCost: { total: 84000, perServing: 28000, pricedLines: 3, totalLines: 4, source: 'reference-vn-market' } },
      reason: 'Ưu tiên nguyên liệu sắp hết hạn.',
      missing: [{ foodId: 'me', name: 'Me' }],
      expiringUsed: [{ foodId: 'c', name: 'Cá lóc', daysLeft: 1 }],
    }],
  };
  const { api } = jest.requireActual('@/api');
  const request = jest.spyOn(api, 'request').mockResolvedValue({ data: ready });
  rc.fetchRecipe.mockResolvedValue({ ...rec('r1', 'Canh chua cá lóc'), comparison: [] });
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  try {
    await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={client}><AIRecommendationScreen /></QueryClientProvider></SafeAreaProvider>);
    await screen.findByText('Ưu tiên nguyên liệu sắp hết hạn.');
    expect(screen.getByText('Chi phí tham khảo: 28.000 ₫/phần · 3/4 nguyên liệu có giá')).toBeTruthy();
    expect(screen.getByText('Ngân sách mỗi phần: 25.000 ₫')).toBeTruthy();
    expect(screen.getByText('Có thể vượt ngân sách (3/4 nguyên liệu có giá)')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm phần thiếu của món AI Canh chua cá lóc vào danh sách' }));
    await screen.findByText('MISSING:Canh chua cá lóc:3');
    expect(rc.fetchRecipe).toHaveBeenCalledWith('s1', 'r1', 3);
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm món AI Canh chua cá lóc vào lịch' }));
    expect(screen.getByText('PLAN:Canh chua cá lóc')).toBeTruthy();
  } finally {
    request.mockRestore();
  }
});

it('đọc lại job AI từ liên kết hộp thư mà không tạo job mới', async () => {
  useLocalSearchParams.mockReturnValue({ spaceId: 's1', jobId: 'j1' });
  const { api } = jest.requireActual('@/api');
  const request = jest.spyOn(api, 'request').mockResolvedValue({
    data: { jobId: 'j1', status: 'ready', context: { date: '2026-12-20', mealSlot: 'lunch', servings: 4, preferences: 'Ưu tiên cá' }, items: [{ recipe: { ...rec('r1', 'Canh chua cá lóc'), comparison: [{ foodId: 'f1', shortQty: 100, available: 0 }] }, reason: 'Ưu tiên nguyên liệu sắp hết hạn.' }] },
  });
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  try {
    await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={client}><AIRecommendationScreen /></QueryClientProvider></SafeAreaProvider>);
    await screen.findByText('Ưu tiên nguyên liệu sắp hết hạn.');
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({ path: '/spaces/s1/ai-recommendations/j1', signal: expect.anything() });
    expect(screen.getByText('20/12/2026 · Trưa · 4 khẩu phần')).toBeTruthy();
    expect(screen.getByText('Theo yêu cầu đã gửi · Ưu tiên cá')).toBeTruthy();
    expect(screen.getByText('Thiếu 1 nguyên liệu')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm món AI Canh chua cá lóc vào lịch' }));
    expect(screen.getByText('PLAN:Canh chua cá lóc')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm phần thiếu của món AI Canh chua cá lóc vào danh sách' }));
    expect(screen.getByText('MISSING:Canh chua cá lóc:4')).toBeTruthy();
    expect(request).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Lấy gợi ý AI mới' })).toBeNull();
  } finally {
    request.mockRestore();
  }
});
