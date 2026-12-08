import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import GroupScreen from '@/app/group';
import * as groups from '@/features/groups/groups';
import { useToastStore } from '@/state/toast';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/api', () => ({ ...jest.requireActual('@/api/errors'), useSessionStore: (sel: any) => sel({ session: { userId: 'u-hieu' } }) }));
jest.mock('@/features/groups/queries', () => ({ useFamilySpace: jest.fn(), useSpaceDetail: jest.fn(), useInviteState: jest.fn() }));
jest.mock('@/features/groups/groups', () => ({
  ...jest.requireActual('@/features/groups/groups'),
  removeMember: jest.fn(), transferLeader: jest.fn(), leaveGroup: jest.fn(),
}));

const { router } = jest.requireMock('expo-router');
const queries = jest.requireMock('@/features/groups/queries');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const members = [
  { userId: 'u-hieu', role: 'leader', fullName: 'Hiếu', avatarObjectId: null },
  { userId: 'u-duc', role: 'member', fullName: 'Đức', avatarObjectId: null },
];

async function setup(opts: { family?: any; members?: any[] } = {}) {
  queries.useFamilySpace.mockReturnValue({ family: 'family' in opts ? opts.family : { id: 'g1', kind: 'family', name: 'Nhóm Gia đình', role: 'leader' }, isLoading: false });
  queries.useInviteState.mockReturnValue({ data: opts.family === undefined || opts.family?.role === 'leader' ? { maxMembers: 10 } : undefined });
  queries.useSpaceDetail.mockReturnValue({ data: { members: opts.members ?? members, recentActivity: [{ seq: 1, kind: 'member.joined', actorName: 'Đức', actorId: null, entityId: null, payload: {}, createdAt: '2025-12-03T00:00:00Z' }] }, isLoading: false, isError: false });
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}><GroupScreen /></QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => { jest.clearAllMocks(); useToastStore.setState({ message: null }); });

describe('UC05 · Gia đình', () => {
  it('trưởng nhóm thấy thành viên, hoạt động, ⋮ và nút Mời thành viên', async () => {
    await setup();
    expect(screen.getByText('Nhóm Gia đình')).toBeTruthy();
    expect(screen.getByText('2/10 thành viên')).toBeTruthy();
    expect(screen.getByText('Hiếu (bạn)')).toBeTruthy();
    expect(screen.getByText('Đức tham gia nhóm')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Trình đơn Đức' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Mời thành viên' }));
    expect(router.push).toHaveBeenCalledWith('/group-invite');
  });

  it('thành viên thường không có ⋮ và không có nút mời', async () => {
    await setup({ family: { id: 'g1', kind: 'family', name: 'Nhóm Gia đình', role: 'member' } });
    expect(screen.queryByRole('button', { name: 'Trình đơn Đức' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mời thành viên' })).toBeNull();
  });

  it('chưa có nhóm hiện trạng thái rỗng với Tham gia và Tạo nhóm', async () => {
    await setup({ family: undefined });
    expect(screen.getByText('Bạn chưa thuộc nhóm gia đình nào')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tham gia nhóm' }));
    expect(router.push).toHaveBeenCalledWith('/group-join');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo nhóm' }));
    expect(router.push).toHaveBeenCalledWith('/group-create');
  });
});

describe('UC07 · xóa, chuyển quyền, rời nhóm', () => {
  it('xóa thành viên qua trình đơn và hộp thoại MSG19', async () => {
    (groups.removeMember as jest.Mock).mockResolvedValue(undefined);
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trình đơn Đức' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Xóa khỏi nhóm' }));
    expect(screen.getByText(/Bạn có chắc chắn muốn xóa Đức khỏi Nhóm Gia đình\?/)).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Xóa khỏi nhóm' }).at(-1)!);
    await waitFor(() => expect(groups.removeMember).toHaveBeenCalledWith('g1', 'u-duc'));
    await waitFor(() => expect(useToastStore.getState().message).toBe('Đã lưu thay đổi.'));
  });

  it('chuyển quyền gọi G09 với thành viên được chọn', async () => {
    (groups.transferLeader as jest.Mock).mockResolvedValue(undefined);
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Trình đơn Đức' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Chuyển quyền trưởng nhóm' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Chuyển quyền' }));
    await waitFor(() => expect(groups.transferLeader).toHaveBeenCalledWith('g1', 'u-duc'));
  });

  it('trưởng nhóm còn thành viên bấm Rời nhóm bị chặn bằng MSG24, không gọi API', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Rời nhóm' }));
    expect(screen.getByText('Bạn là trưởng nhóm. Hãy chuyển quyền cho một thành viên khác trước khi rời nhóm.')).toBeTruthy();
    expect(groups.leaveGroup).not.toHaveBeenCalled();
  });

  it('MSG24 với một thành viên khác: "Chuyển quyền" mở thẳng hộp thoại chuyển quyền cho người đó', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Rời nhóm' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Chuyển quyền' }));
    expect(screen.getByText('Chuyển quyền trưởng nhóm?')).toBeTruthy();
    expect(screen.getByText(/chuyển quyền trưởng nhóm cho Đức/)).toBeTruthy();
  });

  it('MSG24 với nhiều thành viên: đóng hộp thoại và nhắc chọn người ở trình đơn ⋮', async () => {
    await setup({ members: [...members, { userId: 'u-manh', role: 'member', fullName: 'Mạnh', avatarObjectId: null }] });
    await fireEvent.press(screen.getByRole('button', { name: 'Rời nhóm' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Chuyển quyền' }));
    expect(screen.queryByText('Chưa thể rời nhóm')).toBeNull();
    expect(useToastStore.getState().message).toMatch(/trình đơn ⋮/);
  });

  it('trưởng nhóm duy nhất rời nhóm là giải tán, rồi về Trang chủ', async () => {
    (groups.leaveGroup as jest.Mock).mockResolvedValue(undefined);
    await setup({ members: [members[0]] });
    await fireEvent.press(screen.getByRole('button', { name: 'Rời nhóm' }));
    expect(screen.getByText('Giải tán nhóm?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Giải tán nhóm' }));
    await waitFor(() => expect(groups.leaveGroup).toHaveBeenCalledWith('g1'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/(app)/home'));
  });
});
