import { mergedMessage, parseQuickAdd, progress, validateItemDraft, validateListInput, wasMerged } from '@/features/shopping/shopping';

const units = [{ id: 'u-bo', name: 'bó' }, { id: 'u-kg', name: 'kg' }];

describe('validateListInput (BR08)', () => {
  it('tên trống → MSG01, ngày quá khứ → MSG02', () => {
    expect(validateListInput('  ', '2025-12-10', '2025-12-08').name).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(validateListInput('Chợ', '2025-12-05', '2025-12-08').date).toBe('Ngày dự kiến mua không hợp lệ: không được ở quá khứ.');
  });
  it('hợp lệ: hôm nay và tương lai; tên 100 ký tự', () => {
    expect(validateListInput('a'.repeat(100), '2025-12-08', '2025-12-08')).toEqual({});
    expect(validateListInput('a'.repeat(101), '2025-12-09', '2025-12-08').name).toMatch(/1–100/);
    expect(validateListInput('Chợ', null, '2025-12-08').date).toMatch(/dd\/MM\/yyyy/);
  });
});

describe('validateItemDraft', () => {
  it('thiếu tên/lượng, lượng sai MSG16, ghi chú quá dài', () => {
    expect(validateItemDraft({ name: '', quantity: '', unitId: null, notes: '' })).toEqual({ name: expect.any(String), quantity: expect.any(String), unit: expect.any(String) });
    expect(validateItemDraft({ name: 'Thịt', quantity: '0,555', unitId: 'u-kg', notes: '' }).quantity).toBe('Số lượng phải là số dương, tối đa hai chữ số thập phân.');
    expect(validateItemDraft({ name: 'Thịt', quantity: '0,5', unitId: 'u-kg', notes: 'x'.repeat(201) }).notes).toMatch(/200/);
    expect(validateItemDraft({ name: 'Thịt', quantity: '0,5', unitId: 'u-kg', notes: '' })).toEqual({});
  });
});

describe('parseQuickAdd', () => {
  it('"2 bó rau muống" → 2.00 bó, tên rau muống', () => {
    expect(parseQuickAdd('2 bó rau muống', units)).toEqual({ quantity: '2.00', unitId: 'u-bo', name: 'rau muống' });
    expect(parseQuickAdd('0,5 KG thịt ba chỉ', units)).toEqual({ quantity: '0.50', unitId: 'u-kg', name: 'thịt ba chỉ' });
  });
  it('sai dạng hoặc đơn vị lạ → null', () => {
    expect(parseQuickAdd('rau muống', units)).toBeNull();
    expect(parseQuickAdd('2 hộp sữa', units)).toBeNull();
    expect(parseQuickAdd('0 kg thịt', units)).toBeNull();
  });
});

describe('tiến độ và gộp trùng', () => {
  it('progress đếm đã mua và đã nhập tủ, bỏ qua mặt hàng bỏ qua', () => {
    expect(progress([{ status: 'purchased' }, { status: 'stocked' }, { status: 'to_buy' }, { status: 'skipped' }])).toEqual({ done: 2, total: 3 });
    expect(progress([])).toEqual({ done: 0, total: 0 });
  });
  it('wasMerged và mergedMessage theo MSG11', () => {
    expect(wasMerged([{ id: 'a' }], { id: 'a' })).toBe(true);
    expect(wasMerged([{ id: 'a' }], { id: 'b' })).toBe(false);
    expect(mergedMessage({ name: 'Thịt ba chỉ', quantity: 0.8 }, 'kg')).toBe('“Thịt ba chỉ” đã có trong danh sách, số lượng đã được cộng dồn thành 0,8 kg.');
  });
});
