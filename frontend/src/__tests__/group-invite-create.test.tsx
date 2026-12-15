import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import GroupCreate from '@/app/group-create';
import GroupInvite from '@/app/group-invite';
import { ApiError } from '@/api/errors';
import * as groups from '@/features/groups/groups';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('react-native-qrcode-svg', () => 'QRCode');
jest.mock('@/features/groups/queries', () => ({ useFamilySpace: jest.fn(), useInviteState: jest.fn() }));
jest.mock('@/features/groups/groups', () => ({
  ...jest.requireActual('@/features/groups/groups'),
  createInvite: jest.fn(), revokeInvite: jest.fn(), createGroup: jest.fn(),
}));

const queries = jest.requireMock('@/features/groups/queries');
const { router } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}><QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider></SafeAreaProvider>);

beforeEach(() => {
  jest.clearAllMocks();
  queries.useFamilySpace.mockReturnValue({ family: { id: 'g1', kind: 'family', name: 'Nhóm Gia đình', role: 'leader' } });
});

describe('UC06 · A Mời thành viên', () => {
  const active = { status: 'active', code: 'A7K92MXQ', expiresAt: new Date(Date.now() + 47 * 3600e3 + 59 * 60e3).toISOString(), link: 'https://x/join/A7K92MXQ', memberCount: 3, maxMembers: 10 };

  it('hiện mã, trạng thái còn hiệu lực và thu hồi qua hộp thoại MSG19', async () => {
    queries.useInviteState.mockReturnValue({ data: active, isLoading: false, isError: false });
    (groups.revokeInvite as jest.Mock).mockResolvedValue(undefined);
    await wrap(<GroupInvite />);
    expect(screen.getByText('A7K9 2MXQ')).toBeTruthy();
    expect(screen.getByText('Còn hiệu lực')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Thu hồi' }));
    expect(screen.getByText(/Bạn có chắc chắn muốn thu hồi mã mời A7K9 2MXQ\?/)).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Thu hồi' }).at(-1)!);
    await waitFor(() => expect(groups.revokeInvite).toHaveBeenCalledWith('g1'));
  });

  it('tạo mã mới cần xác nhận khi còn mã đang hiệu lực', async () => {
    queries.useInviteState.mockReturnValue({ data: active, isLoading: false, isError: false });
    (groups.createInvite as jest.Mock).mockResolvedValue({});
    await wrap(<GroupInvite />);
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo mã mới' }));
    expect(groups.createInvite).not.toHaveBeenCalled();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Tạo mã mới' }).at(-1)!);
    await waitFor(() => expect(groups.createInvite).toHaveBeenCalledWith('g1'));
  });

  it('nhóm đầy: backend trả 422 thì hiện MSG09 thay vì câu mất kết nối', async () => {
    const error = new ApiError({ kind: 'http', message: 'Nhóm đã đủ thành viên', status: 422, code: 4004 });
    queries.useInviteState.mockReturnValue({ data: undefined, isLoading: false, isError: true, error });
    await wrap(<GroupInvite />);
    expect(screen.getByText('Nhóm đã đạt số thành viên tối đa.')).toBeTruthy();
    expect(screen.queryByText(/Không thể kết nối/)).toBeNull();
  });

  it('không còn mã hiệu lực chỉ có nút Tạo mã mới', async () => {
    queries.useInviteState.mockReturnValue({ data: { ...active, status: 'none', code: null, expiresAt: null, link: null }, isLoading: false, isError: false });
    await wrap(<GroupInvite />);
    expect(screen.getByText('Không còn mã hiệu lực')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Thu hồi' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Chia sẻ' })).toBeNull();
  });
});

describe('UC05 · B2 Tạo nhóm', () => {
  it('tên quá ngắn hiện lỗi và không gọi API', async () => {
    await wrap(<GroupCreate />);
    await fireEvent.changeText(screen.getByLabelText('Tên nhóm *'), 'ab');
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo nhóm' }));
    expect(await screen.findByText('Tên nhóm không hợp lệ: 3–50 ký tự.')).toBeTruthy();
    expect(groups.createGroup).not.toHaveBeenCalled();
  });

  it('mặc định không sao chép dữ liệu, tạo xong sang màn Gia đình', async () => {
    (groups.createGroup as jest.Mock).mockResolvedValue({ id: 'g2', name: 'Nhóm Bạn cùng phòng' });
    await wrap(<GroupCreate />);
    await fireEvent.changeText(screen.getByLabelText('Tên nhóm *'), 'Nhóm Bạn cùng phòng');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Tủ lạnh' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tạo nhóm' }));
    await waitFor(() => expect(groups.createGroup).toHaveBeenCalledWith({ name: 'Nhóm Bạn cùng phòng', copyPersonalData: { lists: false, lots: true, recipes: false } }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/group'));
  });
});
