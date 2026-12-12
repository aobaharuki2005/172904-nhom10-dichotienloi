import { ApiError } from '@/api';
import { isListCompleted, listChoiceLabel, listsInRange, nearestOpenList, planListName, proposalLines, lineErrors, selectedLines, skippedNote, usedForText, validateRange } from '@/features/plan/shortage';

const list = (o: any) => ({ id: 'l', name: 'L', plannedDate: '2025-12-08', status: 'shopping', ...o });

describe('UC10 · bù thiếu từ lịch (logic)', () => {
  it('proposalLines: chọn sẵn, làm tròn lên, xếp theo ngày cần dùng, nhãn "Dùng cho"', () => {
    const r = proposalLines([
      { foodId: 'b', name: 'Me', shortQty: 30, unitId: 'g', neededBy: '2025-12-10', meals: [{ name: 'Canh chua cá lóc', mealDate: '2025-12-10' }] },
      { foodId: 'a', name: 'Cá basa', shortQty: 0.333, unitId: 'kg', neededBy: '2025-12-09', meals: [{ name: 'Cá kho', mealDate: '2025-12-09' }] },
    ]);
    expect(r.map((l) => l.name)).toEqual(['Cá basa', 'Me']);
    expect(r[0]).toMatchObject({ quantity: '0,34', checked: true, usedFor: 'Dùng cho: Cá kho · T3 09/12' });
    expect(r[1].quantity).toBe('30');
  });

  it('usedForText gộp nhiều món', () => {
    expect(usedForText([{ name: 'A', mealDate: '2025-12-09' }, { name: 'B', mealDate: '2025-12-10' }])).toBe('Dùng cho: A · T3 09/12, B · T4 10/12');
  });

  it('skippedNote nêu số món bị bỏ qua (2a)', () => {
    expect(skippedNote([{ name: 'Ăn ngoài', mealDate: '2025-12-13' }])).toBe('1 món không gắn công thức (Ăn ngoài · T7 13/12) đã được bỏ qua.');
    expect(skippedNote([])).toBeNull();
  });

  it('lineErrors chỉ báo dòng đã chọn có lượng sai (MSG16); selectedLines bỏ dòng không chọn', () => {
    const lines = proposalLines([{ foodId: 'a', name: 'A', shortQty: 1, unitId: 'g', neededBy: '2025-12-09', meals: [] }, { foodId: 'b', name: 'B', shortQty: 1, unitId: 'g', neededBy: '2025-12-09', meals: [] }]);
    lines[0].quantity = '0,555';
    lines[1].checked = false;
    lines[1].quantity = 'x';
    expect(lineErrors(lines)).toEqual({ '0': 'Số lượng phải là số dương, tối đa hai chữ số thập phân.' });
    lines[0].quantity = '0,5';
    expect(selectedLines(lines)).toEqual([{ foodId: 'a', unitId: 'g', quantity: '0.50' }]);
  });

  it('listsInRange: chưa hoàn tất và ngày dự kiến trong khoảng', () => {
    const ls = [list({ id: '1', plannedDate: '2025-12-08' }), list({ id: '2', plannedDate: '2025-12-13' }), list({ id: '3', plannedDate: '2025-12-20' }), list({ id: '4', status: 'completed' })];
    expect(listsInRange(ls as any, '2025-12-08', '2025-12-14').map((l) => l.id)).toEqual(['1', '2']);
  });

  it('nearestOpenList chọn danh sách chưa hoàn tất gần hôm nay nhất; nhãn "Hôm nay"', () => {
    const ls = [list({ id: '1', plannedDate: '2025-12-13', name: 'Đi chợ cuối tuần' }), list({ id: '2', plannedDate: '2025-12-08', name: 'Chợ đầu tuần' }), list({ id: '3', plannedDate: '2025-12-08', status: 'completed' })];
    const n = nearestOpenList(ls as any, '2025-12-08')!;
    expect(n.id).toBe('2');
    expect(listChoiceLabel(n, '2025-12-08')).toBe('Chợ đầu tuần · Hôm nay');
    expect(listChoiceLabel(ls[0] as any, '2025-12-08')).toBe('Đi chợ cuối tuần · 13/12/2025');
    expect(nearestOpenList([] as any, '2025-12-08')).toBeUndefined();
  });

  it('planListName và validateRange', () => {
    expect(planListName('2025-12-08', '2025-12-14')).toBe('Mua cho tuần 08/12 – 14/12');
    expect(planListName('2025-12-08', '2025-12-08')).toBe('Mua cho ngày 08/12');
    expect(validateRange('08/12/2025', '14/12/2025', '2025-12-08').range).toEqual({ from: '2025-12-08', to: '2025-12-14' });
    expect(validateRange('xx', '14/12/2025', '2025-12-08').from).toMatch(/không hợp lệ/);
    expect(validateRange('10/12/2025', '09/12/2025', '2025-12-08').to).toMatch(/không được trước/);
    expect(validateRange('01/12/2025', '09/12/2025', '2025-12-08').to).toBe('Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới.');
    expect(validateRange('08/12/2025', '10/03/2026', '2025-12-08').to).toBe('Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới.');
  });
  it('isListCompleted nhận lỗi 422 mã 4004 BR08 (danh sách đích đã hoàn tất)', () => {
    const err = (code: number, message: string) => new ApiError({ kind: 'http', status: 422, code, message });
    expect(isListCompleted(err(4004, 'BR08: Danh sách đã hoàn tất'))).toBe(true);
    expect(isListCompleted(err(4004, 'Không thể quy đổi giữa các nhóm đại lượng'))).toBe(false);
    expect(isListCompleted(new Error('x'))).toBe(false);
  });
});
