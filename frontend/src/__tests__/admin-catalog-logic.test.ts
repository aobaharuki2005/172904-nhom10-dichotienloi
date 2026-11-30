import { ApiError } from '@/api';
import { MSG22, activeChip, catalogErrorMessage, catalogFailure, msg02, validateName } from '@/features/admin/catalog';

const http = (status: number, code: number) => new ApiError({ kind: 'http', status, code, message: 'x' });

describe('UC23 · logic danh mục', () => {
  it('MSG02 và MSG22 nguyên văn', () => {
    expect(msg02('Tên loại', 'tối đa 100 ký tự')).toBe('Tên loại không hợp lệ: tối đa 100 ký tự.');
    expect(MSG22).toBe('Dữ liệu danh mục đang được sử dụng nên không thể xóa, chỉ có thể chuyển sang Ngừng sử dụng.');
  });

  it('chip trạng thái luôn có chữ', () => {
    expect(activeChip(true)).toEqual({ label: 'Đang dùng', tone: 'green' });
    expect(activeChip(false)).toEqual({ label: 'Ngừng sử dụng', tone: 'gray' });
  });

  it('kiểm tra tên: bắt buộc, tối đa 100', () => {
    expect(validateName('Tên loại', '   ')).toBe('Vui lòng nhập đầy đủ các trường bắt buộc.');
    expect(validateName('Tên loại', 'x'.repeat(101))).toBe('Tên loại không hợp lệ: tối đa 100 ký tự.');
    expect(validateName('Tên loại', 'Đồ khô')).toBeNull();
  });

  it('phân loại lỗi ghi', () => {
    expect(catalogFailure(http(409, 4003))).toBe('duplicate');
    expect(catalogFailure(http(409, 4002))).toBe('conflict');
    expect(catalogFailure(http(422, 4004))).toBe('inUse');
    expect(catalogFailure(http(400, 2002))).toBe('invalid');
    expect(catalogFailure(new ApiError({ kind: 'network', message: 'x' }))).toBe('offline');
    expect(catalogFailure(new Error('x'))).toBe('other');
    expect(catalogErrorMessage(http(409, 4003), 'Tên loại')).toBe('Tên loại không hợp lệ: đã tồn tại, vui lòng nhập tên khác.');
    expect(catalogErrorMessage(http(422, 4004), 'Tên loại')).toBe(MSG22);
    expect(catalogErrorMessage(http(400, 2002), 'Tên loại', 'Hệ số sai.')).toBe('Hệ số sai.');
  });
});
