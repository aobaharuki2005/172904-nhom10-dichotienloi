import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RecipeForm from '@/app/recipe-form';
import { ApiError } from '@/api/errors';
import { useToastStore } from '@/state/toast';

let mockParams: Record<string, string | undefined> = {};
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useLocalSearchParams: () => mockParams }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useActiveSpace: jest.fn() }));
jest.mock('@/features/catalog/queries', () => ({ ...jest.requireActual('@/features/catalog/queries'), useCatalog: jest.fn(), useFoodDirectory: jest.fn() }));
jest.mock('@/features/recipes/queries', () => ({ useRecipe: jest.fn(), useInvalidateRecipes: jest.fn() }));
jest.mock('@/features/fridge/pickers', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  return {
    ...jest.requireActual('@/features/fridge/pickers'),
    FoodPickerSheet: ({ visible, onPick }: any) => (visible ? React.createElement(Pressable, { accessibilityRole: 'button', accessibilityLabel: 'Chọn Cà chua', onPress: () => onPick({ id: 'f1', name: 'Cà chua', unitId: 'u-g' }) }, React.createElement(Text, null, 'Cà chua')) : null),
  };
});
jest.mock('@/features/account/media', () => ({ ...jest.requireActual('@/features/account/media'), uploadAvatar: jest.fn() }));
jest.mock('@/features/recipes/recipes', () => ({ ...jest.requireActual('@/features/recipes/recipes'), createRecipe: jest.fn(), updateRecipe: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const ImagePicker = jest.requireMock('expo-image-picker');
const rq = jest.requireMock('@/features/recipes/queries');
const rc = jest.requireMock('@/features/recipes/recipes');
const media = jest.requireMock('@/features/account/media');
const home = jest.requireMock('@/features/home/queries');
const cq = jest.requireMock('@/features/catalog/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const catalog = { categories: [], locations: [], units: [{ id: 'u-g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true }, { id: 'u-kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false }] };

async function setup() {
  await render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}><RecipeForm /></QueryClientProvider></SafeAreaProvider>);
}

async function fillValid() {
  await fireEvent.changeText(screen.getByLabelText('Tên món *'), 'Cà chua xào');
  await fireEvent.press(screen.getByRole('button', { name: 'Thêm nguyên liệu' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn Cà chua' }));
  await fireEvent.changeText(screen.getByLabelText('Lượng Cà chua'), '300');
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  useToastStore.setState({ message: null });
  home.useActiveSpace.mockReturnValue({ spaceId: 's1' });
  cq.useCatalog.mockReturnValue({ data: catalog });
  cq.useFoodDirectory.mockReturnValue({ data: { f1: { id: 'f1', name: 'Cà chua' } }, isError: false, refetch: jest.fn() });
  rq.useRecipe.mockReturnValue({ data: undefined, isError: false, refetch: jest.fn() });
  rq.useInvalidateRecipes.mockReturnValue(jest.fn().mockResolvedValue(undefined));
  rc.createRecipe.mockResolvedValue({ id: 'new1', version: 1 });
  rc.updateRecipe.mockResolvedValue({});
});

describe('UC15 · 02 Tạo công thức', () => {
  it('E01: để trống hiện MSG01 ở tên và nguyên liệu, không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getAllByText('Vui lòng nhập đầy đủ các trường bắt buộc.').length).toBe(2);
    expect(rc.createRecipe).not.toHaveBeenCalled();
  });

  it('lượng sai hiện MSG16 dưới dòng nguyên liệu', async () => {
    await setup();
    await fillValid();
    await fireEvent.changeText(screen.getByLabelText('Lượng Cà chua'), '0,555');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Số lượng phải là số dương, tối đa hai chữ số thập phân.')).toBeTruthy();
    expect(rc.createRecipe).not.toHaveBeenCalled();
  });

  it('bữa phù hợp chọn một, bấm lại để bỏ chọn; lưu gửi mealSlot, bước, tùy chọn rồi quay lại với MSG10', async () => {
    await setup();
    await fillValid();
    await fireEvent.press(screen.getByRole('button', { name: 'Trưa' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tối' }));
    expect(screen.getByRole('button', { name: 'Trưa' }).props.accessibilityState.selected).toBe(false);
    expect(screen.getByRole('button', { name: 'Tối' }).props.accessibilityState.selected).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Tối' }));
    expect(screen.getByRole('button', { name: 'Tối' }).props.accessibilityState.selected).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Trưa' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Bắt buộc Cà chua' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm bước' }));
    await fireEvent.changeText(screen.getByLabelText('Bước 1'), 'Xào cà chua');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(rc.createRecipe).toHaveBeenCalled());
    expect(rc.createRecipe.mock.calls[0][1]).toEqual({
      name: 'Cà chua xào', servings: 2, mealSlot: 'lunch', cookMinutes: 0, steps: ['Xào cà chua'], notes: '',
      ingredients: [{ foodId: 'f1', unitId: 'u-g', quantity: '300.00', optional: true }],
    });
    expect(router.back).toHaveBeenCalled();
    expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.');
  });

  it('ảnh món: tải lên (purpose recipe) rồi gắn imageObjectId bằng R04 với version vừa tạo', async () => {
    ImagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://a.jpg', mimeType: 'image/jpeg', fileSize: 1000 }] });
    media.uploadAvatar.mockResolvedValue('obj1');
    await setup();
    await fillValid();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm ảnh món' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(rc.updateRecipe).toHaveBeenCalled());
    expect(media.uploadAvatar).toHaveBeenCalledWith('new1', expect.objectContaining({ uri: 'file://a.jpg' }), 'recipe');
    expect(rc.updateRecipe).toHaveBeenCalledWith('s1', 'new1', 1, expect.objectContaining({ imageObjectId: 'obj1' }));
  });

  it('ảnh quá 5 MB hiện lỗi "Ảnh món không hợp lệ…" và không chọn', async () => {
    ImagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://a.jpg', mimeType: 'image/jpeg', fileSize: 6 * 1024 * 1024 }] });
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm ảnh món' }));
    expect(screen.getByText('Ảnh món không hợp lệ: chọn ảnh PNG hoặc JPEG, tối đa 5 MB.')).toBeTruthy();
  });

  it('mất kết nối giữ dữ liệu, hiện MSG33 và Thử lại', async () => {
    rc.createRecipe.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'x' }));
    await setup();
    await fillValid();
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await screen.findByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
    expect(screen.getByLabelText('Tên món *').props.value).toBe('Cà chua xào');
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
  });
});

describe('UC15 · A1 Sửa công thức', () => {
  it('điền sẵn dữ liệu (tên nguyên liệu từ danh bạ) và lưu bằng If-Match theo version', async () => {
    mockParams = { id: 'r1' };
    rq.useRecipe.mockReturnValue({ data: { id: 'r1', name: 'Canh chua', servings: 2, cookMinutes: 30, mealSlot: 'lunch', notes: '', steps: ['B1'], imageObjectId: 'img1', version: 5, ingredients: [{ foodId: 'f1', unitId: 'u-kg', quantity: 0.5, optional: false }] }, isError: false, refetch: jest.fn() });
    await setup();
    await screen.findByText('Sửa công thức');
    expect(screen.getByLabelText('Tên món *').props.value).toBe('Canh chua');
    expect(screen.getByLabelText('Lượng Cà chua').props.value).toBe('0,5');
    await fireEvent.changeText(screen.getByLabelText('Tên món *'), 'Canh chua cá');
    await fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(rc.updateRecipe).toHaveBeenCalled());
    expect(rc.updateRecipe.mock.calls[0].slice(0, 3)).toEqual(['s1', 'r1', 5]);
    expect(rc.updateRecipe.mock.calls[0][3]).toMatchObject({ name: 'Canh chua cá', imageObjectId: 'img1', mealSlot: 'lunch' });
  });
});
