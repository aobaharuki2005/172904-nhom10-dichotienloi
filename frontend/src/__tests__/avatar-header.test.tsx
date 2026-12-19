import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionStore } from '@/api';
import { Avatar } from '@/components/Avatar';
import { TabHeader } from '@/features/home/TabHeader';
import * as media from '@/features/account/media';

jest.mock('expo-router', () => {
  const React = jest.requireActual('react');
  return {
    router: { push: jest.fn() },
    useFocusEffect: (callback: () => void) => React.useEffect(() => callback(), [callback]),
  };
});
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});
jest.mock('@/features/account/media', () => ({ getMediaUrl: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useProfile: jest.fn(), useSpaces: jest.fn(), useUnreadCount: jest.fn(), useActiveSpace: jest.fn() }));
jest.mock('@/features/home/SpaceSheet', () => ({ SpaceSheet: () => null }));
jest.mock('@/features/home/AccountSheet', () => ({ AccountSheet: () => null }));

const q = jest.requireMock('@/features/home/queries');
const secure = jest.requireMock('expo-secure-store') as { __store: Map<string, string> };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => render(
  <SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider></SafeAreaProvider>,
);

beforeEach(() => {
  jest.clearAllMocks();
  secure.__store.clear();
  useSessionStore.setState({ session: null });
});

describe('Avatar (b)', () => {
  it('không có ảnh thì hiện chữ cái đầu, không gọi Y05', async () => {
    await wrap(<Avatar name="đức" size={36} />);
    expect(screen.getByText('Đ')).toBeTruthy();
    expect(media.getMediaUrl).not.toHaveBeenCalled();
  });

  it('có objectId thì hiện ảnh từ URL ký', async () => {
    (media.getMediaUrl as jest.Mock).mockResolvedValue('https://s3/a.jpg');
    await wrap(<Avatar objectId="o1" name="Hiếu" size={36} label="Ảnh của Hiếu" />);
    expect((await screen.findByLabelText('Ảnh của Hiếu')).props.source).toEqual({ uri: 'https://s3/a.jpg' });
  });

  it('lấy URL lỗi thì giữ chữ cái đầu', async () => {
    (media.getMediaUrl as jest.Mock).mockRejectedValue(new Error('403'));
    await wrap(<Avatar objectId="o1" name="Hiếu" size={36} label="Ảnh của Hiếu" />);
    expect(await screen.findByText('H')).toBeTruthy();
    expect(screen.queryByLabelText('Ảnh của Hiếu')).toBeNull();
  });
});

describe('TabHeader khi mở app mất mạng (g)', () => {
  it('hiện MSG33 kèm Thử lại tải lại hồ sơ, không gian và hộp thư', async () => {
    const { ApiError } = jest.requireActual('@/api/errors');
    const err = new ApiError({ kind: 'network', message: 'x' });
    const profile = { data: undefined, isError: true, error: err, refetch: jest.fn() };
    const spaces = { data: undefined, isError: true, error: err, refetch: jest.fn() };
    const unread = { data: undefined, refetch: jest.fn() };
    q.useProfile.mockReturnValue(profile);
    q.useSpaces.mockReturnValue(spaces);
    q.useUnreadCount.mockReturnValue(unread);
    q.useActiveSpace.mockReturnValue({ space: undefined, spaces: [] });
    await wrap(<TabHeader title="Trang chủ" />);
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
    expect(screen.getByText('—')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(profile.refetch).toHaveBeenCalled();
    expect(spaces.refetch).toHaveBeenCalled();
    expect(unread.refetch).toHaveBeenCalled();
  });

  it('có dữ liệu thì không hiện banner', async () => {
    q.useProfile.mockReturnValue({ data: { fullName: 'Hiếu', avatarObjectId: null }, isError: false });
    q.useSpaces.mockReturnValue({ data: [], isError: false });
    q.useUnreadCount.mockReturnValue({ data: 0, refetch: jest.fn() });
    q.useActiveSpace.mockReturnValue({ space: { id: 's', kind: 'family', name: 'Nhóm Gia đình', role: 'leader' }, spaces: [] });
    await wrap(<TabHeader title="Trang chủ" />);
    expect(screen.getByText('Nhóm Gia đình')).toBeTruthy();
    expect(screen.getByText('H')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
  });

  it('lưu tên hồ sơ và không gian đã biết để dùng khi mở app lúc mất mạng', async () => {
    useSessionStore.setState({ session: { userId: 'u-hieu' } as never });
    q.useProfile.mockReturnValue({ data: { fullName: 'Hiếu', avatarObjectId: null }, isError: false });
    q.useSpaces.mockReturnValue({ data: [], isError: false });
    q.useUnreadCount.mockReturnValue({ data: 0, refetch: jest.fn() });
    q.useActiveSpace.mockReturnValue({ space: { id: 's', kind: 'family', name: 'Nhóm Gia đình', role: 'leader' }, spaces: [] });
    await wrap(<TabHeader title="Trang chủ" />);
    await waitFor(() => {
      expect(JSON.parse(secure.__store.get('dicho.header.u-hieu') ?? '{}')).toEqual({ fullName: 'Hiếu', spaceName: 'Nhóm Gia đình' });
    });
  });

  it('mở app lúc mất mạng hiện lại tên đã lưu thay vì header trống', async () => {
    const { ApiError } = jest.requireActual('@/api/errors');
    useSessionStore.setState({ session: { userId: 'u-hieu' } as never });
    secure.__store.set('dicho.header.u-hieu', JSON.stringify({ fullName: 'Hiếu', spaceName: 'Nhóm Gia đình' }));
    const err = new ApiError({ kind: 'network', message: 'x' });
    q.useProfile.mockReturnValue({ data: undefined, isError: true, error: err, refetch: jest.fn() });
    q.useSpaces.mockReturnValue({ data: undefined, isError: true, error: err, refetch: jest.fn() });
    q.useUnreadCount.mockReturnValue({ data: undefined, refetch: jest.fn() });
    q.useActiveSpace.mockReturnValue({ space: undefined, spaces: [] });
    await wrap(<TabHeader title="Trang chủ" />);
    expect(await screen.findByText('Nhóm Gia đình')).toBeTruthy();
    expect(await screen.findByText('H')).toBeTruthy();
    expect(screen.getByText('Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.')).toBeTruthy();
  });

  it('làm mới số thông báo chưa đọc khi tab được focus', async () => {
    const unread = { data: 0, refetch: jest.fn() };
    q.useProfile.mockReturnValue({ data: { fullName: 'Hiếu', avatarObjectId: null }, isError: false });
    q.useSpaces.mockReturnValue({ data: [], isError: false });
    q.useUnreadCount.mockReturnValue(unread);
    q.useActiveSpace.mockReturnValue({ space: undefined, spaces: [] });
    await wrap(<TabHeader title="Trang chủ" />);
    expect(unread.refetch).toHaveBeenCalled();
  });
});
