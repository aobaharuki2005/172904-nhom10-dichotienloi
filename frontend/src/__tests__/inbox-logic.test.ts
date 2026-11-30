import { dayLabel, groupByDay, inboxKind, inboxRoute } from '@/features/account/inbox';
import { pushRoute } from '@/features/account/push';

const now = new Date(2026, 11, 8, 10, 0, 0);
const at = (d: number, h = 9) => new Date(2026, 11, d, h, 0, 0).toISOString();
const n = (id: string, createdAt: string) => ({ id, title: id, body: '', type: 'activity', readAt: null, createdAt });

describe('hộp thư · logic', () => {
  it('nhãn ngày: hôm nay, hôm qua, ngày cũ hơn dd/MM/yyyy', () => {
    expect(dayLabel(at(8), now)).toBe('Hôm nay');
    expect(dayLabel(at(7), now)).toBe('Hôm qua');
    expect(dayLabel(at(1), now)).toBe('01/12/2026');
  });

  it('nhóm theo ngày giữ thứ tự và gộp các thông báo cùng ngày', () => {
    const sections = groupByDay([n('a', at(8, 9)), n('b', at(8, 7)), n('c', at(7)), n('d', at(1))], now);
    expect(sections.map((s) => [s.label, s.items.map((i) => i.id)])).toEqual([['Hôm nay', ['a', 'b']], ['Hôm qua', ['c']], ['01/12/2026', ['d']]]);
  });

  it('loại và màn đích theo type; báo cáo nhận biết bằng tiêu đề', () => {
    expect(inboxKind({ type: 'expiry', title: 'Nhắc hạn thực phẩm' })).toBe('expiry');
    expect(inboxRoute({ type: 'expiry', title: 'x' })).toBe('/expiring');
    expect(inboxRoute({ type: 'activity', title: 'Báo cáo đã sẵn sàng' })).toBe('/statistics');
    expect(inboxRoute({ type: 'assignment', title: 'x' })).toBe('/shopping');
    expect(inboxRoute({ type: 'activity', title: 'Thành viên mới' })).toBeNull();
  });

  it('thông báo đẩy: route theo type hoặc trường route', () => {
    expect(pushRoute({ type: 'expiry' })).toBe('/expiring');
    expect(pushRoute({ type: 'assignment', route: 'shopping' })).toBe('/shopping');
    expect(pushRoute({ type: 'activity' }, 'Báo cáo đã sẵn sàng')).toBe('/statistics');
    expect(pushRoute({ type: 'activity' })).toBeNull();
  });
});
