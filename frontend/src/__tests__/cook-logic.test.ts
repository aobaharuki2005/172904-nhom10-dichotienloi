import { ApiError } from '@/api/errors';
import { allocateExpired, allocateLots, cookSubtitle, lotExpiryNote, buildCookBody, buildCookDraft, canConfirm, cookErrorKind, cookLineErrors, cookOutcome, isAlreadyCookedPreview, lineIssue, lotQuantityLabel, shortLabel } from '@/features/plan/cook';

const catalog: any = {
  categories: [],
  locations: [],
  units: [
    { id: 'g', name: 'g', dimension: 'mass', factorToBase: 1, isBase: true },
    { id: 'kg', name: 'kg', dimension: 'mass', factorToBase: 1000, isBase: false },
    { id: 'qua', name: 'quả', dimension: 'count', factorToBase: 1, isBase: true },
  ],
};
const lot = (id: string, quantity: number, expiresOn = '2025-12-09') => ({ lotId: id, expiresOn, quantity });
const line = (o: any = {}) => ({ foodId: 'cc', name: 'Cà chua', unitId: 'g', dimension: 'mass', optional: false, requiredQuantity: 500, shortQuantity: 0, deductions: [lot('A', 400), lot('B', 100)], expiredLots: [], ...o });
const preview = (...lines: any[]) => ({ meal: { id: 'm1', version: 3, date: '2025-12-08' }, servings: 3, lines }) as any;
const draft = (lines: any[], units: any = { cc: 'kg' }) => buildCookDraft(preview(...lines), units, catalog);

describe('UC19 · xác nhận đã nấu (logic)', () => {
  it('nháp đổi đơn vị cơ sở sang đơn vị của công thức và nhãn lô/lượng thiếu', () => {
    const d = draft([line({ shortQuantity: 200, deductions: [lot('A', 300)] })]);
    expect(d[0]).toMatchObject({ displayUnitName: 'kg', factor: 1000, quantity: '0,5', included: true });
    expect(lotQuantityLabel(d[0], d[0].lots[0])).toBe('0,3 kg');
    expect(shortLabel(d[0])).toBe('0,2 kg');
  });

  it('khác nhóm đại lượng thì rơi về đơn vị cơ sở; nguyên liệu tùy chọn không dùng sẵn', () => {
    const d = draft([line({ optional: true })], { cc: 'qua' });
    expect(d[0].displayUnitName).toBe('g');
    expect(d[0].included).toBe(false);
  });

  it('mặc định gửi lượng theo đơn vị cơ sở, không gửi lotIds (backend trừ FEFO)', () => {
    const body = buildCookBody(draft([line(), line({ foodId: 'egg', unitId: 'qua', dimension: 'count', requiredQuantity: 4, deductions: [lot('E', 4)] })], { cc: 'kg', egg: 'qua' }), 3, false);
    expect(body).toEqual({ servings: 3, lines: [{ foodId: 'cc', unitId: 'g', quantity: '500.00' }, { foodId: 'egg', unitId: 'qua', quantity: '4.00' }] });
  });

  it('sửa lượng thực dùng theo kg đổi về g; tùy chọn chỉ gửi khi bật', () => {
    const d = draft([line(), line({ foodId: 'tieu', optional: true })], { cc: 'kg' });
    d[0].quantity = '0,3';
    expect(buildCookBody(d, 3, false).lines).toEqual([{ foodId: 'cc', unitId: 'g', quantity: '300.00' }]);
    d[1].included = true;
    d[1].quantity = '5';
    expect(buildCookBody(d, 3, false).lines).toHaveLength(2);
  });

  it('thiếu tồn kho: cần "Bỏ qua" mới xác nhận được, lượng gửi bị chặn ở phần có trong tủ (E01b)', () => {
    const d = draft([line({ shortQuantity: 200, deductions: [lot('A', 300)] })]);
    expect(lineIssue(d[0])).toBe('short');
    expect(canConfirm(d)).toBe(false);
    d[0].outside = true;
    expect(lineIssue(d[0])).toBeNull();
    expect(canConfirm(d)).toBe(true);
    expect(buildCookBody(d, 3, false).lines).toEqual([{ foodId: 'cc', unitId: 'g', quantity: '300.00' }]);
  });

  it('không có gì trong tủ: bỏ qua thì gửi lượng 0 (lấy ngoài tủ)', () => {
    const d = draft([line({ shortQuantity: 500, deductions: [] })]);
    d[0].outside = true;
    expect(buildCookBody(d, 3, false).lines).toEqual([{ foodId: 'cc', unitId: 'g', quantity: 0 }]);
  });

  it('chỉ còn lô hết hạn (4b): phải tích chọn, khi tích gửi lotIds của lô đó', () => {
    const d = draft([line({ deductions: [], shortQuantity: 0, expiredLots: [lot('X', 600, '2025-12-06')] })]);
    expect(lineIssue(d[0])).toBe('expiredOnly');
    expect(canConfirm(d)).toBe(false);
    d[0].expiredPicked = ['X'];
    expect(lineIssue(d[0])).toBeNull();
    expect(buildCookBody(d, 3, false).lines).toEqual([{ foodId: 'cc', unitId: 'g', quantity: '500.00', lotIds: ['X'] }]);
  });

  it('lô còn hạn không đủ, tích thêm lô hết hạn: gửi cả hai nhóm lô', () => {
    const d = draft([line({ deductions: [lot('A', 300)], shortQuantity: 200, expiredLots: [lot('X', 200, '2025-12-06')] })]);
    d[0].expiredPicked = ['X'];
    expect(lineIssue(d[0])).toBeNull();
    expect(buildCookBody(d, 3, false).lines).toEqual([{ foodId: 'cc', unitId: 'g', quantity: '500.00', lotIds: ['A', 'X'] }]);
  });

  it('bỏ qua trừ kho chỉ gửi skipStock', () => {
    expect(buildCookBody(draft([line()]), 2, true)).toEqual({ servings: 2, skipStock: true });
  });

  it('lượng sai hiện MSG16 và chặn xác nhận; 0 hợp lệ', () => {
    const d = draft([line()]);
    d[0].quantity = '0,555';
    expect(cookLineErrors(d)).toEqual({ cc: 'Số lượng phải là số dương, tối đa hai chữ số thập phân.' });
    expect(canConfirm(d)).toBe(false);
    d[0].quantity = '0';
    expect(canConfirm(d)).toBe(true);
    d[0].quantity = '';
    expect(canConfirm(d)).toBe(false);
  });

  it('phân loại lỗi: 409 là xung đột kể cả khi thiếu tồn kho; mất mạng; món đã nấu', () => {
    expect(cookErrorKind(new ApiError({ kind: 'http', status: 409, code: 4002, message: 'x' }))).toBe('conflict');
    expect(cookErrorKind(new ApiError({ kind: 'network', message: 'x' }))).toBe('offline');
    expect(cookErrorKind(new Error('x'))).toBe('other');
    expect(isAlreadyCookedPreview(new ApiError({ kind: 'http', status: 422, code: 4004, message: 'Món đã nấu' }))).toBe(true);
    expect(isAlreadyCookedPreview(new ApiError({ kind: 'http', status: 422, code: 4004, message: 'Không xác nhận nấu món trong tương lai' }))).toBe(false);
  });

  it('kết quả: alreadyCooked và có trừ kho hay không', () => {
    expect(cookOutcome({ alreadyCooked: true, skippedStock: false })).toEqual({ alreadyCooked: true, stockDeducted: true });
    expect(cookOutcome({ alreadyCooked: false, skippedStock: true })).toEqual({ alreadyCooked: false, stockDeducted: false });
  });

  it('lượng mặc định từ 1.000 g trở lên vẫn hợp lệ và gửi đúng (dấu chấm tách nghìn)', () => {
    const d = draft([line({ requiredQuantity: 1000, deductions: [lot('A', 1000)] })], { cc: 'g' });
    expect(d[0].quantity).toBe('1.000');
    expect(cookLineErrors(d)).toEqual({});
    expect(buildCookBody(d, 4, false).lines).toEqual([{ foodId: 'cc', unitId: 'g', quantity: '1000.00' }]);
    expect(allocateLots(d[0]).lots.map((x) => x.base)).toEqual([1000]);
  });

  it('ước tính lô trừ khi sửa lượng: lấp theo FEFO tới mức tối đa của bảng xem trước', () => {
    const d = draft([line()]);
    expect(allocateLots(d[0]).lots.map((x) => x.base)).toEqual([400, 100]);
    d[0].quantity = '0,3';
    expect(allocateLots(d[0]).lots.map((x) => x.base)).toEqual([300, 0]);
    d[0].quantity = '0,7';
    expect(allocateLots(d[0])).toMatchObject({ overflow: 200 });
  });

  it('lô hết hạn: lượng trừ dự kiến là phần còn thiếu sau lô còn hạn, tối đa lượng của lô', () => {
    const d = draft([line({ deductions: [lot('A', 300)], shortQuantity: 200, expiredLots: [lot('X', 150, '2025-12-06'), lot('Y', 400, '2025-12-05')] })]);
    expect(allocateExpired(d[0])).toEqual({ X: 150, Y: 200 });
    d[0].expiredPicked = ['X'];
    expect(allocateExpired(d[0])).toEqual({ X: 150, Y: 50 });
  });

  it('hạn của lô: Còn n ngày (hổ phách khi ≤ 3), Quá hạn, Hết hạn hôm nay', () => {
    expect(lotExpiryNote('2025-12-09', '2025-12-08')).toEqual({ text: 'Còn 1 ngày', tone: 'warn' });
    expect(lotExpiryNote('2025-12-14', '2025-12-08')).toEqual({ text: 'Còn 6 ngày', tone: 'normal' });
    expect(lotExpiryNote('2025-12-06', '2025-12-08')).toEqual({ text: 'Quá hạn 2 ngày', tone: 'expired' });
    expect(lotExpiryNote('2025-12-08', '2025-12-08').text).toBe('Hết hạn hôm nay');
  });

  it('phụ đề màn: hôm nay hoặc ngày khác', () => {
    expect(cookSubtitle({ name: 'Trứng xào cà chua', date: '2025-12-08', mealSlot: 'lunch' }, '2025-12-08', 'Trưa', 'T2 08/12')).toBe('Trứng xào cà chua · Trưa hôm nay');
    expect(cookSubtitle({ name: 'Thịt kho', date: '2025-12-07', mealSlot: 'dinner' }, '2025-12-08', 'Tối', 'CN 07/12')).toBe('Thịt kho · Tối CN 07/12');
  });
});
