import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CookScreen from '@/app/cook';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() }, useLocalSearchParams: () => ({ mealId: 'm1' }), useFocusEffect: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ useCatalog: jest.fn() }));
jest.mock('@/features/plan/queries', () => ({ useCookPreview: jest.fn() }));
jest.mock('@/features/recipes/queries', () => ({ useRecipe: jest.fn() }));
jest.mock('@/features/plan/cook', () => ({ ...jest.requireActual('@/features/plan/cook'), cookMeal: jest.fn() }));
jest.mock('@/features/shared/format', () => ({ ...jest.requireActual('@/features/shared/format'), todayVn: () => '2025-12-08' }));

const { router } = jest.requireMock('expo-router');
const pq = jest.requireMock('@/features/plan/queries');
const rq = jest.requireMock('@/features/recipes/queries');
const cook = jest.requireMock('@/features/plan/cook');
const home = jest.requireMock('@/features/home/queries');
const cq = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

const catalog = { categories: [], locations: [], units: [{ id: 'g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true }, { id: 'kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false }, { id: 'qua', name: 'quả', dimension: 'count', factorToBase: 1, isBase: true }] };
const lot = (id: string, exp: string, q: number) => ({ lotId: id, expiresOn: exp, quantity: q });
const meal = { id: 'm1', recipeId: 'r1', name: 'Trứng xào cà chua', date: '2025-12-08', mealSlot: 'lunch', servings: 3, status: 'planned', version: 4 };
const tomato = (o: any = {}) => ({ foodId: 'cc', name: 'Cà chua', unitId: 'g', dimension: 'mass', optional: false, requiredQuantity: 500, shortQuantity: 0, deductions: [lot('A', '2025-12-09', 400), lot('B', '2025-12-14', 100)], expiredLots: [], ...o });
const egg = (o: any = {}) => ({ foodId: 'egg', name: 'Trứng gà', unitId: 'qua', dimension: 'count', optional: false, requiredQuantity: 4, shortQuantity: 0, deductions: [lot('E', '2025-12-15', 4)], expiredLots: [], ...o });
const setPreview = (lines: any[], extra: any = {}) => pq.useCookPreview.mockReturnValue({ data: { meal, servings: 3, lines }, isError: false, refetch: jest.fn(), ...extra });

async function setup() {
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><CookScreen /></QueryClientProvider></SafeAreaProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ message: null, action: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  cq.useCatalog.mockReturnValue({ data: catalog });
  rq.useRecipe.mockReturnValue({ data: { ingredients: [{ foodId: 'cc', unitId: 'kg' }, { foodId: 'egg', unitId: 'qua' }] }, isError: false });
  setPreview([tomato(), egg()]);
  cook.cookMeal.mockResolvedValue({ alreadyCooked: false, skippedStock: false });
});

describe('UC19 · 02 Xác nhận đã nấu', () => {
  it('bảng xem trước: phụ đề, khẩu phần, nguyên liệu cần, lô FEFO với lượng trừ theo đơn vị công thức', async () => {
    await setup();
    expect(screen.getByText('Trứng xào cà chua · Trưa hôm nay')).toBeTruthy();
    expect(screen.getByText('Lô có hạn dùng sớm nhất được trừ trước (FEFO).')).toBeTruthy();
    expect(screen.getByText('Cà chua · cần 0,5 kg')).toBeTruthy();
    expect(screen.getByText('Lô HSD 09/12')).toBeTruthy();
    expect(screen.getByText('trừ 0,4 kg')).toBeTruthy();
    expect(screen.getByText('trừ 0,1 kg')).toBeTruthy();
    expect(screen.getByText('Còn 6 ngày')).toBeTruthy();
    expect(screen.getByText('Trứng gà · cần 4 quả')).toBeTruthy();
  });

  it('Xác nhận: gửi một dòng cho mỗi nguyên liệu theo đơn vị cơ sở kèm If-Match là version món, toast MSG10, đóng màn', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Lượng thực dùng Cà chua'), '0,3');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(cook.cookMeal).toHaveBeenCalled());
    const [space, m, body] = cook.cookMeal.mock.calls[0];
    expect(space).toBe('s1');
    expect(m.version).toBe(4);
    expect(body).toEqual({ servings: 3, lines: [{ foodId: 'cc', unitId: 'g', quantity: '300.00' }, { foodId: 'egg', unitId: 'qua', quantity: '4.00' }] });
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
    expect(router.back).toHaveBeenCalled();
  });

  it('lượng sai hiện MSG16 và không gọi API', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Lượng thực dùng Cà chua'), '0,555');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(screen.getByText('Số lượng phải là số dương, tối đa hai chữ số thập phân.')).toBeTruthy();
    expect(cook.cookMeal).not.toHaveBeenCalled();
  });

  it('E02: "Bỏ qua trừ kho" chỉ gửi skipStock', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ qua trừ kho' }));
    await waitFor(() => expect(cook.cookMeal).toHaveBeenCalledWith('s1', expect.anything(), { servings: 3, skipStock: true }, expect.any(String)));
  });

  it('E01/E01b: thiếu tồn kho chặn Xác nhận tới khi "Bỏ qua"; "Hoàn tác" quay lại; gửi lượng bị chặn ở phần có trong tủ', async () => {
    setPreview([tomato({ shortQuantity: 200, deductions: [lot('A', '2025-12-09', 300)] }), egg()]);
    await setup();
    expect(screen.getByText('Thiếu 0,2 kg – không có trong tủ')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(screen.getByText(/Còn nguyên liệu thiếu hoặc lô đã hết hạn chưa xử lý/)).toBeTruthy();
    expect(cook.cookMeal).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Bổ sung tồn kho' }));
    expect(router.push).toHaveBeenCalledWith('/pantry-add');
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ qua phần thiếu Cà chua' }));
    expect(screen.getByText('0,2 kg dùng nguồn ngoài tủ.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Hoàn tác'));
    expect(screen.getByText('Thiếu 0,2 kg – không có trong tủ')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Bỏ qua phần thiếu Cà chua' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(cook.cookMeal).toHaveBeenCalled());
    expect(cook.cookMeal.mock.calls[0][2].lines[0]).toEqual({ foodId: 'cc', unitId: 'g', quantity: '300.00' });
  });

  it('E01 (4b): chỉ còn lô hết hạn phải tích chọn rồi gửi lotIds của lô đó', async () => {
    setPreview([tomato(), egg({ deductions: [], expiredLots: [lot('X', '2025-12-06', 6)] })]);
    await setup();
    expect(screen.getByText('Chỉ còn lô đã hết hạn: không tự trừ, tích chọn nếu vẫn dùng.')).toBeTruthy();
    expect(screen.getByText('Quá hạn 2 ngày')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(cook.cookMeal).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Dùng lô HSD 06/12 đã hết hạn' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(cook.cookMeal).toHaveBeenCalled());
    expect(cook.cookMeal.mock.calls[0][2].lines[1]).toEqual({ foodId: 'egg', unitId: 'qua', quantity: '4.00', lotIds: ['X'] });
  });

  it('nguyên liệu tùy chọn chỉ gửi khi được tích', async () => {
    setPreview([tomato(), egg({ foodId: 'tieu', name: 'Tiêu', unitId: 'g', dimension: 'mass', optional: true, requiredQuantity: 5, deductions: [lot('T', '2025-12-20', 5)] })]);
    await setup();
    expect(screen.getByText('Tiêu (tùy chọn) · cần 5 g')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(cook.cookMeal).toHaveBeenCalled());
    expect(cook.cookMeal.mock.calls[0][2].lines).toHaveLength(1);
  });

  it('E03: 409 hiện "Dữ liệu đã thay đổi" kèm "Tải lại bảng xem trước"', async () => {
    const refetch = jest.fn();
    setPreview([tomato(), egg()], { refetch });
    cook.cookMeal.mockRejectedValue(new ApiError({ kind: 'http', status: 409, code: 4002, message: 'x' }));
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByText('Dữ liệu đã thay đổi');
    await fireEvent.press(screen.getByRole('button', { name: 'Tải lại bảng xem trước' }));
    expect(refetch).toHaveBeenCalled();
  });

  it('E04: phản hồi alreadyCooked báo "Món này đã được xác nhận nấu – không trừ kho lần nữa."', async () => {
    cook.cookMeal.mockResolvedValue({ alreadyCooked: true, skippedStock: false });
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(useToastStore.getState().message).toBe('Món này đã được xác nhận nấu – không trừ kho lần nữa.');
  });

  it('E04: xem trước báo "Món đã nấu" thì báo và đóng màn', async () => {
    pq.useCookPreview.mockReturnValue({ data: undefined, isError: true, error: new ApiError({ kind: 'http', status: 422, code: 4004, message: 'Món đã nấu' }), refetch: jest.fn() });
    await setup();
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(useToastStore.getState().message).toBe('Món này đã được xác nhận nấu – không trừ kho lần nữa.');
  });

  it('mất kết nối khi xác nhận giữ nguyên bảng và hiện MSG33; xem trước lỗi có Thử lại', async () => {
    cook.cookMeal.mockRejectedValue(new ApiError({ kind: 'network', message: 'x' }));
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
    expect(screen.getByLabelText('Lượng thực dùng Cà chua').props.value).toBe('0,5');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('đổi khẩu phần gọi lại xem trước với khẩu phần mới', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Tăng khẩu phần thực tế' }));
    expect(pq.useCookPreview).toHaveBeenLastCalledWith('m1', 4);
  });
});
