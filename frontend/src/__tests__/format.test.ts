import { addDays, diffDays, formatDate, formatQuantity, formatVnd, parseDate, parseQuantity, parseVnd, todayVn } from '@/features/shared/format';

describe('lượng', () => {
  it('parseQuantity nhận dấu phẩy hoặc chấm và trả chuỗi 2 chữ số', () => {
    expect(parseQuantity('0,5')).toBe('0.50');
    expect(parseQuantity(' 1.25 ')).toBe('1.25');
    expect(parseQuantity('3')).toBe('3.00');
  });
  it('parseQuantity hiểu lại dạng formatQuantity có dấu chấm tách nghìn', () => {
    for (const n of [1000, 1250, 1500.5, 12000, 1234567.89]) expect(parseQuantity(formatQuantity(n))).toBe(n.toFixed(2));
    expect(parseQuantity('1.250')).toBe('1250.00');
    expect(parseQuantity('1.250,5')).toBe('1250.50');
    expect(parseQuantity('1.2500')).toBeNull();
    expect(parseQuantity('0.555')).toBeNull();
    expect(parseQuantity('0,555')).toBeNull();
  });
  it('parseQuantity từ chối rỗng, 0, âm, quá 2 chữ số thập phân, chữ', () => {
    for (const bad of ['', '0', '0,00', '-1', '1,234', 'abc', '1,2,3']) expect(parseQuantity(bad)).toBeNull();
  });
  it('formatQuantity dùng dấu phẩy, tách nghìn bằng dấu chấm, bỏ số 0 thừa', () => {
    expect(formatQuantity(0.5)).toBe('0,5');
    expect(formatQuantity(2)).toBe('2');
    expect(formatQuantity(1250)).toBe('1.250');
    expect(formatQuantity(0.333333)).toBe('0,33');
    expect(formatQuantity(1.5)).toBe('1,5');
  });
});

describe('tiền', () => {
  it('formatVnd và parseVnd', () => {
    expect(formatVnd(60000)).toBe('60.000 ₫');
    expect(formatVnd(0)).toBe('0 ₫');
    expect(formatVnd(1250000)).toBe('1.250.000 ₫');
    expect(parseVnd('25.000')).toBe(25000);
    expect(parseVnd('')).toBeNull();
    expect(parseVnd('12a')).toBeNull();
    expect(parseVnd('1.2.3')).toBeNull();
    expect(parseVnd('1.234.567')).toBe(1234567);
    expect(parseVnd('60000')).toBe(60000);
    expect(parseVnd('5,5')).toBeNull();
  });
});

describe('ngày', () => {
  it('todayVn tính theo giờ Việt Nam (UTC+7)', () => {
    expect(todayVn(Date.UTC(2025, 11, 7, 17, 30))).toBe('2025-12-08');
    expect(todayVn(Date.UTC(2025, 11, 7, 16, 59))).toBe('2025-12-07');
  });
  it('addDays và diffDays qua ranh giới tháng', () => {
    expect(addDays('2025-12-30', 3)).toBe('2026-01-02');
    expect(addDays('2025-12-08', -8)).toBe('2025-11-30');
    expect(diffDays('2025-12-08', '2025-12-15')).toBe(7);
    expect(diffDays('2025-12-08', '2025-12-07')).toBe(-1);
  });
  it('formatDate và parseDate', () => {
    expect(formatDate('2025-12-08')).toBe('08/12/2025');
    expect(parseDate('8/12/2025')).toBe('2025-12-08');
    expect(parseDate('31/02/2025')).toBeNull();
    expect(parseDate('2025-12-08')).toBeNull();
  });
});
