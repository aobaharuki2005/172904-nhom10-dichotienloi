import { ApiError } from '@/api';
import {
  classifyGroupError, describeActivity, formatExpiry, formatInviteCode, formatRemaining, groupErrorMessage,
  isValidInviteCode, normalizeInviteCode, parseInviteQr, validateGroupName,
} from '@/features/groups/groups';

const rule = (message: string) => new ApiError({ kind: 'http', status: 422, code: 4004, message });

describe('mã mời (BR06)', () => {
  it('chuẩn hóa và định dạng', () => {
    expect(normalizeInviteCode('a7k9 2mxq')).toBe('A7K92MXQ');
    expect(formatInviteCode('A7K92MXQ')).toBe('A7K9 2MXQ');
  });
  it('chỉ nhận 8 ký tự không có 0, O, 1, I', () => {
    expect(isValidInviteCode('A7K9 2MXQ')).toBe(true);
    expect(isValidInviteCode('A7K9 2MX')).toBe(false);
    expect(isValidInviteCode('A7K9 2MX0')).toBe(false);
    expect(isValidInviteCode('A7K9 2MXO')).toBe(false);
    expect(isValidInviteCode('A7K9 2MX1')).toBe(false);
    expect(isValidInviteCode('A7K9 2MXI')).toBe(false);
  });
  it('đọc mã từ QR là mã trần hoặc liên kết mời', () => {
    expect(parseInviteQr('A7K92MXQ')).toBe('A7K92MXQ');
    expect(parseInviteQr('https://dctl.app/moi/../join/A7K92MXQ')).toBe('A7K92MXQ');
    expect(parseInviteQr('https://example.com/join/A7K92MXQ?x=1')).toBe('A7K92MXQ');
    expect(parseInviteQr('hello world')).toBeNull();
  });
});

describe('tên nhóm và thời gian', () => {
  it('tên 3–50 ký tự', () => {
    expect(validateGroupName('ab')).not.toBeNull();
    expect(validateGroupName(' Nhóm Gia đình ')).toBeNull();
    expect(validateGroupName('x'.repeat(51))).not.toBeNull();
  });
  it('còn bao lâu và giờ hết hạn', () => {
    const now = new Date('2025-12-08T10:15:00').getTime();
    expect(formatRemaining('2025-12-10T10:14:00', now)).toBe('Còn 47 giờ 59 phút');
    expect(formatRemaining('2025-12-01T10:14:00', now)).toBeNull();
    expect(formatExpiry('2025-12-10T10:14:00')).toBe('Hết hạn lúc 10:14, 10/12/2025');
  });
});

describe('phân loại lỗi', () => {
  it('nhận biết các lỗi quy tắc theo nội dung', () => {
    expect(classifyGroupError(rule('Mã mời sai hoặc đã hết hạn'))).toBe('invalidCode');
    expect(classifyGroupError(rule('Bạn đã tham gia một nhóm gia đình'))).toBe('alreadyInGroup');
    expect(classifyGroupError(rule('Nhóm đã đủ thành viên'))).toBe('full');
    expect(classifyGroupError(rule('Hãy chuyển quyền trưởng nhóm trước khi rời nhóm'))).toBe('leaderMustTransfer');
    expect(classifyGroupError(new ApiError({ kind: 'http', status: 403, code: 3007, message: 'x' }))).toBe('forbidden');
    expect(classifyGroupError(new ApiError({ kind: 'network', message: 'x' }))).toBe('offline');
  });
  it('dùng đúng chữ MSG07, MSG08, MSG09', () => {
    expect(groupErrorMessage(rule('Mã mời sai hoặc đã hết hạn'))).toBe('Mã mời không tồn tại, đã hết hạn hoặc đã bị thu hồi.');
    expect(groupErrorMessage(rule('Bạn đã tham gia một nhóm gia đình'), { currentGroupName: 'Nhóm Gia đình' })).toBe(
      'Bạn đang là thành viên của nhóm Nhóm Gia đình. Vui lòng rời nhóm hiện tại trước khi tham gia hoặc tạo nhóm mới.',
    );
    expect(groupErrorMessage(rule('Nhóm đã đủ thành viên'), { maxMembers: 10 })).toBe('Nhóm đã đạt số thành viên tối đa (10 người).');
  });
});

describe('hoạt động gần đây', () => {
  const base = { seq: 1, entityId: null, actorId: null, createdAt: '2025-12-08T00:00:00Z' };
  it('mô tả sự kiện đã biết, bỏ qua loại lạ', () => {
    expect(describeActivity({ ...base, kind: 'member.joined', actorName: 'Mạnh', payload: {} })).toBe('Mạnh tham gia nhóm');
    expect(describeActivity({ ...base, kind: 'space.created', actorName: 'Lan', payload: {} })).toBe('Lan tạo nhóm');
    expect(describeActivity({ ...base, kind: 'x.y', actorName: 'Lan', payload: {} })).toBeNull();
  });
});
