import {
  CONFIG_DEFS,
  changeSummary,
  configHint,
  configSaveError,
  displayValue,
  initialInputs,
  msg27,
  parseInputs,
} from '@/features/admin/configs';
import { ApiError } from '@/api';
import { MSG33 } from '@/features/shared/messages';

const def = (key: string) => CONFIG_DEFS.find((d) => d.key === key)!;

describe('UC25 · logic cấu hình', () => {
  it('có đủ 10 tham số theo thứ tự hi-fi', () => {
    expect(CONFIG_DEFS.map((d) => d.title)).toEqual([
      'Ngưỡng nhắc mặc định N',
      'Khung giờ chạy nhắc nhở',
      'Số thành viên tối đa mỗi nhóm',
      'Thời hạn mã mời',
      'Thời hạn mã OTP',
      'Ngưỡng đáp ứng tối thiểu θ',
      'Trọng số R, E, F',
      'Số món gợi ý tối đa',
      'Khoảng lập kế hoạch tối đa',
      'Số lô tối đa trong thông báo tổng hợp',
    ]);
  });

  it('hiển thị giá trị và mô tả đúng hi-fi', () => {
    expect(displayValue(def('reminder.defaultDays'), 3)).toBe('3 ngày');
    expect(displayValue(def('reminder.runAt'), '08:00')).toBe('08:00');
    expect(displayValue(def('group.maxMembers'), 10)).toBe('10');
    expect(displayValue(def('invite.ttlHours'), 48)).toBe('48 giờ');
    expect(displayValue(def('otp.ttlMinutes'), 5)).toBe('5 phút');
    expect(displayValue(def('suggest.theta'), 0.6)).toBe('0,6');
    expect(displayValue(def('suggest.weights'), { r: 0.6, e: 0.3, f: 0.1 })).toBe('0,6; 0,3; 0,1');
    expect(displayValue(def('mealplan.horizonDays'), 28)).toBe('28 ngày');
    expect(displayValue(def('reminder.maxLotsPerNotice'), undefined)).toBe('–');
    expect(configHint(def('reminder.defaultDays'))).toBe('1–7 ngày · UC04, UC14');
    expect(configHint(def('suggest.weights'))).toBe('Mỗi trọng số 0–1, tổng bằng 1 · UC18');
  });

  it('MSG27 nguyên văn', () => {
    expect(msg27(def('group.maxMembers'))).toBe('Giá trị của Số thành viên tối đa mỗi nhóm phải nằm trong khoảng 2–30.');
  });

  it('số nguyên: biên và định dạng', () => {
    const d = def('group.maxMembers');
    expect(parseInputs(d, ['12'])).toEqual({ ok: true, value: 12 });
    expect(parseInputs(d, ['2'])).toEqual({ ok: true, value: 2 });
    expect(parseInputs(d, ['30'])).toEqual({ ok: true, value: 30 });
    for (const bad of ['1', '31', '', 'abc', '1,5', '-3']) expect(parseInputs(d, [bad])).toEqual({ ok: false, error: msg27(d) });
  });

  it('giờ nhắc: 05:00–21:00', () => {
    const d = def('reminder.runAt');
    for (const ok of ['05:00', '08:30', '20:59', '21:00']) expect(parseInputs(d, [ok]).ok).toBe(true);
    for (const bad of ['04:59', '21:01', '8:00', '25:00', '']) expect(parseInputs(d, [bad]).ok).toBe(false);
  });

  it('θ: 0,3–1,0 nhận dấu phẩy', () => {
    const d = def('suggest.theta');
    expect(parseInputs(d, ['0,35'])).toEqual({ ok: true, value: 0.35 });
    expect(parseInputs(d, ['1'])).toEqual({ ok: true, value: 1 });
    for (const bad of ['0,29', '1,01', '0,555', 'x']) expect(parseInputs(d, [bad]).ok).toBe(false);
  });

  it('trọng số: mỗi giá trị 0–1 và tổng bằng 1', () => {
    const d = def('suggest.weights');
    expect(parseInputs(d, ['0,5', '0,3', '0,2'])).toEqual({ ok: true, value: { r: 0.5, e: 0.3, f: 0.2 } });
    expect(parseInputs(d, ['0,6', '0,3', '0,1']).ok).toBe(true);
    expect(parseInputs(d, ['0,5', '0,5', '0,5']).ok).toBe(false);
    expect(parseInputs(d, ['1,2', '0', '0']).ok).toBe(false);
    expect(parseInputs(d, ['0,5', '0,5']).ok).toBe(false);
    expect(msg27(d)).toBe('Giá trị của Trọng số R, E, F phải nằm trong khoảng 0–1 và có tổng bằng 1.');
  });

  it('chữ điền sẵn và tóm tắt cũ → mới', () => {
    expect(initialInputs(def('suggest.weights'), { r: 0.6, e: 0.3, f: 0.1 })).toEqual(['0,6', '0,3', '0,1']);
    expect(initialInputs(def('suggest.theta'), 0.6)).toEqual(['0,6']);
    expect(initialInputs(def('group.maxMembers'), 10)).toEqual(['10']);
    expect(changeSummary(def('group.maxMembers'), 10, 12)).toBe('Thay đổi: 10 → 12. Có hiệu lực cho lần xử lý kế tiếp.');
    expect(changeSummary(def('group.maxMembers'), 10, 10)).toBe('Chưa có thay đổi.');
    expect(changeSummary(def('invite.ttlHours'), 48, 72)).toBe('Thay đổi: 48 giờ → 72 giờ. Có hiệu lực cho lần xử lý kế tiếp.');
  });

  it('lỗi lưu: mất mạng MSG33, 400 thành MSG27', () => {
    const d = def('group.maxMembers');
    expect(configSaveError(d, new ApiError({ kind: 'network', message: 'x' }))).toBe(MSG33);
    expect(configSaveError(d, new ApiError({ kind: 'http', status: 400, code: 2002, message: 'Tham số ngoài miền cho phép' }))).toBe(msg27(d));
    expect(configSaveError(d, new ApiError({ kind: 'http', status: 500, message: 'x' }))).toContain('Không thể thực hiện');
  });
});
