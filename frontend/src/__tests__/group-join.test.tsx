import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import GroupJoin from '@/app/group-join';
import { ApiError } from '@/api';
import * as groups from '@/features/groups/groups';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/features/groups/queries', () => ({ useFamilySpace: () => ({ family: { id: 'g', name: 'Nhóm Gia đình' } }) }));
jest.mock('@/features/groups/groups', () => ({ ...jest.requireActual('@/features/groups/groups'), previewJoin: jest.fn() }));

const { router } = jest.requireMock('expo-router');
const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const setup = () => render(<SafeAreaProvider initialMetrics={metrics}><GroupJoin /></SafeAreaProvider>);
const rule = (message: string) => new ApiError({ kind: 'http', status: 422, code: 4004, message });

beforeEach(() => jest.clearAllMocks());

describe('UC06 · B3 Nhập mã mời', () => {
  it('mã hợp lệ gọi xem trước và sang màn xác nhận', async () => {
    (groups.previewJoin as jest.Mock).mockResolvedValue({ id: 'g', name: 'Nhóm Gia đình', memberCount: 3, maxMembers: 10, leaderName: 'Hiếu', dryRun: true, role: '', joinedAt: null });
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Mã mời *'), 'a7k92mxq');
    expect(screen.getByDisplayValue('A7K9 2MXQ')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/group-join-confirm', params: { code: 'A7K92MXQ', name: 'Nhóm Gia đình', leader: 'Hiếu', count: '3', max: '10' } }));
  });

  it('mã chứa ký tự không hợp lệ hiện MSG07 và không gọi API', async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Mã mời *'), 'A7K92MX0');
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByText('Mã mời không tồn tại, đã hết hạn hoặc đã bị thu hồi.')).toBeTruthy();
    expect(groups.previewJoin).not.toHaveBeenCalled();
  });

  it('đang ở nhóm khác hiện MSG08 kèm tên nhóm', async () => {
    (groups.previewJoin as jest.Mock).mockRejectedValue(rule('Bạn đã tham gia một nhóm gia đình'));
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Mã mời *'), 'A7K92MXQ');
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByText(/Bạn đang là thành viên của nhóm Nhóm Gia đình\./)).toBeTruthy();
  });

  it('nhóm đầy hiện MSG09', async () => {
    (groups.previewJoin as jest.Mock).mockRejectedValue(rule('Nhóm đã đủ thành viên'));
    await setup();
    await fireEvent.changeText(screen.getByLabelText('Mã mời *'), 'A7K92MXQ');
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByText('Nhóm đã đạt số thành viên tối đa (10 người).')).toBeTruthy();
  });

  it('Quét mã QR mở màn quét', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Quét mã QR' }));
    expect(router.push).toHaveBeenCalledWith('/group-scan');
  });
});
