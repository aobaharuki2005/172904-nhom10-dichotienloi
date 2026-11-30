import {
  categoryShares, costChangeText, countChangeText, defaultGroupBy, exportFileName, fillSeries, formatBaseQuantity, importedLots, isValidRange, mondayOf, niceMax, parseCustomRange,
  pollExport, presetRange, quantitiesText, rangeLabel, reasonCounts, REPORT_MSG, wasteRateCaption, wasteRowValue,
} from '@/features/reports/reports';

describe('UC21 · khoảng thời gian', () => {
  it('Tuần này (T2–CN) và Tháng này theo ngày hôm nay', () => {
    expect(mondayOf('2026-11-30')).toBe('2026-11-30');
    expect(mondayOf('2026-12-06')).toBe('2026-11-30');
    expect(presetRange('week', '2026-12-03')).toEqual({ from: '2026-11-30', to: '2026-12-06' });
    expect(presetRange('month', '2026-12-08')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(presetRange('month', '2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });

  it('BR21: từ ≤ đến, tối đa 12 tháng (đúng như backend)', () => {
    expect(isValidRange('2026-01-01', '2026-12-31')).toBe(true);
    expect(isValidRange('2026-01-01', '2027-01-01')).toBe(false);
    expect(isValidRange('2026-02-01', '2026-01-01')).toBe(false);
    expect(isValidRange('2026-01-01', '2026-01-01')).toBe(true);
  });

  it('ô ngày tùy chọn: định dạng sai, khoảng sai (MSG25), hợp lệ', () => {
    expect(parseCustomRange('1/13/2025', '08/12/2025')).toEqual({ error: 'Từ ngày không hợp lệ: nhập theo dd/MM/yyyy.' });
    expect(parseCustomRange('01/09/2025', 'abc')).toEqual({ error: 'Đến ngày không hợp lệ: nhập theo dd/MM/yyyy.' });
    expect(parseCustomRange('01/09/2024', '08/12/2025')).toEqual({ error: REPORT_MSG.range });
    expect(parseCustomRange('01/09/2025', '08/12/2025')).toEqual({ range: { from: '2025-09-01', to: '2025-12-08' } });
    expect(REPORT_MSG.range).toBe('Khoảng thời gian không hợp lệ. Vui lòng chọn tối đa 12 tháng.');
  });

  it('nhãn khoảng và nhóm mặc định', () => {
    expect(rangeLabel('2025-12-01', '2025-12-31')).toBe('01/12 – 31/12/2025');
    expect(rangeLabel('2025-11-01', '2026-01-31')).toBe('01/11/2025 – 31/01/2026');
    expect(defaultGroupBy('consumption', { from: '2025-12-01', to: '2025-12-31' })).toBe('day');
    expect(defaultGroupBy('consumption', { from: '2025-11-01', to: '2025-12-31' })).toBe('week');
    expect(defaultGroupBy('waste', { from: '2025-12-01', to: '2025-12-31' })).toBe('week');
    expect(defaultGroupBy('waste', { from: '2025-01-01', to: '2025-12-31' })).toBe('month');
  });
});

describe('UC21 · chuỗi thời gian', () => {
  it('điền kỳ trống theo tuần bắt đầu từ thứ Hai', () => {
    const b = fillSeries([{ period: '2025-12-01', totalCost: 70000, quantities: {} }], 'week', { from: '2025-12-01', to: '2025-12-31' });
    expect(b.map((x) => x.label)).toEqual(['01/12', '08/12', '15/12', '22/12', '29/12']);
    expect(b[0].totalCost).toBe(70000);
    expect(b[1].totalCost).toBe(0);
  });

  it('theo ngày và theo tháng', () => {
    expect(fillSeries([], 'day', { from: '2025-12-01', to: '2025-12-03' }).map((x) => x.label)).toEqual(['01', '02', '03']);
    expect(fillSeries([], 'month', { from: '2025-11-15', to: '2026-01-05' }).map((x) => x.label)).toEqual(['11/2025', '12/2025', '01/2026']);
  });

  it('trần trục y', () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(1.8)).toBe(2);
    expect(niceMax(70)).toBe(100);
    expect(niceMax(480)).toBe(500);
    expect(niceMax(2)).toBe(2);
  });
});

describe('UC21 · định dạng và so sánh', () => {
  it('lượng cơ sở không cộng chéo nhóm đại lượng', () => {
    expect(formatBaseQuantity('mass', 2500)).toBe('2,5 kg');
    expect(formatBaseQuantity('mass', 800)).toBe('800 g');
    expect(formatBaseQuantity('volume', 500)).toBe('500 ml');
    expect(formatBaseQuantity('count', 24)).toBe('24 cái');
    expect(quantitiesText({ count: 9, mass: 800 })).toBe('800 g · 9 cái');
    expect(quantitiesText({})).toBe('');
  });

  it('tỷ lệ lãng phí và số lô nhập suy ra', () => {
    expect(importedLots(5, 0.1)).toBe(50);
    expect(importedLots(0, 0)).toBeNull();
    expect(wasteRateCaption({ lots: 6, wasteRate: 6 / 29 })).toBe('6/29 lô nhập tủ');
    expect(wasteRateCaption({ lots: 0, wasteRate: 0 })).toBe('so với lô nhập tủ');
  });

  it('thay đổi so với kỳ trước', () => {
    expect(countChangeText(1, 'tháng trước')).toBe('+1 so với tháng trước');
    expect(countChangeText(-2, 'tuần trước')).toBe('−2 so với tuần trước');
    expect(countChangeText(0, 'kỳ trước')).toBe('không đổi so với kỳ trước');
    expect(costChangeText(86000, 97727, 'tháng trước')).toBe('−12% so với tháng trước');
    expect(costChangeText(79500, 0, 'kỳ trước')).toBe('+79.500 ₫ so với kỳ trước');
    expect(costChangeText(0, 0, 'kỳ trước')).toBe('không đổi so với kỳ trước');
  });

  it('lý do luôn đủ ba nhóm, lý do lạ gộp vào Khác', () => {
    const r = reasonCounts([{ reason: 'Hỏng', lots: 3, totalCost: 100 }, { reason: 'Bị chuột cắn', lots: 1, totalCost: 50 }, { reason: 'Khác', lots: 1, totalCost: 10 }]);
    expect(r).toEqual([{ reason: 'Hết hạn', lots: 0, totalCost: 0 }, { reason: 'Hỏng', lots: 3, totalCost: 100 }, { reason: 'Khác', lots: 2, totalCost: 60 }]);
  });

  it('cơ cấu theo loại: chi tiêu theo tiền, tiêu thụ theo khối lượng, tổng 100%', () => {
    const cats = [
      { categoryId: 'a', name: 'Rau củ', totalCost: 130000, quantities: { mass: 3000 } },
      { categoryId: 'b', name: 'Thực phẩm khác', totalCost: 227000, quantities: { count: 16, mass: 1000 } },
    ];
    expect(categoryShares(cats, 'spending').map((s) => [s.name, s.percent])).toEqual([['Thực phẩm khác', 64], ['Rau củ', 36]]);
    expect(categoryShares(cats, 'consumption').map((s) => [s.name, s.percent])).toEqual([['Rau củ', 75], ['Thực phẩm khác', 25]]);
    expect(categoryShares(null, 'spending')).toEqual([]);
    expect(categoryShares([{ categoryId: 'x', name: 'A', totalCost: 0, quantities: {} }], 'spending')).toEqual([]);
  });

  it('dòng bị bỏ nhiều nhất: lô thiếu giá ghi rõ (BR21)', () => {
    expect(wasteRowValue({ foodId: '1', name: 'Rau muống', dimension: 'count', quantity: 3, totalCost: 25000 })).toBe('3 cái · 25.000 ₫');
    expect(wasteRowValue({ foodId: '1', name: 'Đậu phụ', dimension: 'count', quantity: 1, totalCost: 0 })).toBe('1 cái · chưa đủ thông tin giá');
    expect(REPORT_MSG.unpricedFootnote(1)).toBe('1 lô thiếu đơn giá – chỉ tính vào số lượng, không cộng vào giá trị (BR21).');
  });
});

describe('UC22 · xuất báo cáo (logic)', () => {
  it('tên tệp theo loại và khoảng', () => {
    expect(exportFileName('waste', { from: '2025-12-01', to: '2025-12-31' }, 'pdf')).toBe('lang-phi_2025-12-01_2025-12-31.pdf');
    expect(exportFileName('consumption', { from: '2025-12-01', to: '2025-12-08' }, 'csv')).toBe('tieu-thu_2025-12-01_2025-12-08.csv');
  });


  it('thăm dò tới khi sẵn sàng, quá hạn thì timeout, hủy thì aborted', async () => {
    const api = require('@/api').api;
    const spy = jest.spyOn(api, 'get');
    const seq = ['pending', 'pending', 'ready'];
    spy.mockImplementation(async () => ({ data: { exportId: 'e1', status: seq.shift(), expiresAt: 'x' } }) as any);
    const sleeps: number[] = [];
    const r = await pollExport('s', 'e1', { sleep: async (ms) => void sleeps.push(ms) });
    expect(r.outcome).toBe('ready');
    expect(sleeps).toHaveLength(2);

    spy.mockImplementation(async () => ({ data: { exportId: 'e1', status: 'pending', expiresAt: 'x' } }) as any);
    let t = 0;
    const timeout = await pollExport('s', 'e1', { sleep: async () => void (t += 40_000), now: () => t, timeoutMs: 60_000 });
    expect(timeout.outcome).toBe('timeout');

    const signal = { aborted: true };
    expect((await pollExport('s', 'e1', { signal })).outcome).toBe('aborted');

    spy.mockImplementation(async () => ({ data: { exportId: 'e1', status: 'failed', error: 'x', expiresAt: 'x' } }) as any);
    expect((await pollExport('s', 'e1')).outcome).toBe('failed');
    spy.mockRestore();
  });
});
