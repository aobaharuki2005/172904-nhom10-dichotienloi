import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { TabHeader } from '@/features/home/TabHeader';
import * as media from '@/features/account/media';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/account/media', () => ({ getMediaUrl: jest.fn() }));
jest.mock('@/features/home/queries', () => ({ useProfile: jest.fn(), useSpaces: jest.fn(), useUnreadCount: jest.fn(), useActiveSpace: jest.fn() }));
jest.mock('@/features/home/SpaceSheet', () => ({ SpaceSheet: () => null }));
jest.mock('@/features/home/AccountSheet', () => ({ AccountSheet: () => null }));

const q = jest.requireMock('@/features/home/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => render(
  <SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider></SafeAreaProvider>,
);

beforeEach(() => jest.clearAllMocks());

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
    q.useUnreadCount.mockReturnValue({ data: 0 });
    q.useActiveSpace.mockReturnValue({ space: { id: 's', kind: 'family', name: 'Nhóm Gia đình', role: 'leader' }, spaces: [] });
    await wrap(<TabHeader title="Trang chủ" />);
    expect(screen.getByText('Nhóm Gia đình')).toBeTruthy();
    expect(screen.getByText('H')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
  });
});
