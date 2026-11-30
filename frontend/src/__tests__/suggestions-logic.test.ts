import { expiringChip, isServingsUnsupported, missingLabel, SUGGEST_MSG, suggestionLabel, suggestionMeta, suggestionMode } from '@/features/plan/suggestions';
import { ApiError } from '@/api/errors';

const item = (o: any = {}) => ({ recipe: { cookMinutes: 30, name: 'Canh chua' }, missing: [], expiringUsed: [], ...o });

describe('UC18 · gợi ý món (logic)', () => {
  it('nhãn Đủ/Thiếu k nguyên liệu và tên món thiếu duy nhất', () => {
    expect(suggestionLabel(item())).toBe('Đủ nguyên liệu');
    expect(suggestionLabel(item({ missing: [{ name: 'Me' }, { name: 'Giá' }] }))).toBe('Thiếu 2 nguyên liệu');
    expect(missingLabel(item({ missing: [{ name: 'Cà chua' }] }))).toBe('Thiếu 1 nguyên liệu: Cà chua');
    expect(missingLabel(item({ missing: [{ name: 'A' }, { name: 'B' }] }))).toBe('Thiếu 2 nguyên liệu');
  });

  it('dòng phụ: thời gian nấu và thực phẩm sắp hết hạn được dùng', () => {
    expect(suggestionMeta(item({ expiringUsed: [{ name: 'Cá lóc' }, { name: 'Dứa' }] }))).toBe('30 phút · Dùng cá lóc, dứa');
    expect(suggestionMeta(item())).toBe('30 phút');
    expect(suggestionMeta(item({ recipe: { cookMinutes: 0 } }))).toBe('');
  });

  it('chip hổ phách: backend bỏ daysLeft khi bằng 0 nên hiểu là hết hạn hôm nay', () => {
    expect(expiringChip({ foodId: 'a', name: 'Cá lóc', daysLeft: 1 })).toBe('Cá lóc · Còn 1 ngày');
    expect(expiringChip({ foodId: 'a', name: 'Cà chua' })).toBe('Cà chua · Hết hạn hôm nay');
  });

  it('chọn nhánh theo meta.fallback', () => {
    const m = (fallback: any) => ({ items: [], meta: { fallback, theta: 0.6 } });
    expect(suggestionMode(m('none'))).toBe('normal');
    expect(suggestionMode(m('empty_pantry'))).toBe('emptyPantry');
    expect(suggestionMode(m('below_threshold'))).toBe('belowThreshold');
    expect(SUGGEST_MSG.noMatch).toBe('Chưa có món nào phù hợp với thực phẩm hiện có. Dưới đây là các món gần đủ nguyên liệu nhất.');
  });

  it('nhận ra lỗi khẩu phần không biểu diễn chính xác (400 mã 2002)', () => {
    expect(isServingsUnsupported(new ApiError({ kind: 'http', status: 400, code: 2002, message: 'x' }))).toBe(true);
    expect(isServingsUnsupported(new ApiError({ kind: 'http', status: 500, code: 2002, message: 'x' }))).toBe(false);
    expect(isServingsUnsupported(new Error('x'))).toBe(false);
  });
});
