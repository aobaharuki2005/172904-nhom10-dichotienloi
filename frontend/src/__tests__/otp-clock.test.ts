import { OTP_RESEND_SECONDS, OTP_TTL_SECONDS, formatCountdown, otpClock } from '@/features/auth/register';

describe('otpClock', () => {
  const t0 = 1_000_000;

  it('vừa gửi: còn đủ hạn và chờ đủ thời gian gửi lại', () => {
    expect(otpClock(t0, t0)).toEqual({ expiresIn: OTP_TTL_SECONDS, resendIn: OTP_RESEND_SECONDS });
  });

  it('đếm ngược theo giây đã trôi', () => {
    expect(otpClock(t0, t0 + 15_000)).toEqual({ expiresIn: 285, resendIn: 45 });
    expect(otpClock(t0, t0 + 15_900)).toEqual({ expiresIn: 285, resendIn: 45 });
  });

  it('sau 60 giây được gửi lại, sau 5 phút mã hết hạn, không âm', () => {
    expect(otpClock(t0, t0 + 60_000).resendIn).toBe(0);
    expect(otpClock(t0, t0 + 299_000).expiresIn).toBe(1);
    expect(otpClock(t0, t0 + 300_000).expiresIn).toBe(0);
    expect(otpClock(t0, t0 + 900_000)).toEqual({ expiresIn: 0, resendIn: 0 });
  });

  it('đồng hồ lệch về trước không cho giá trị vượt giới hạn', () => {
    expect(otpClock(t0, t0 - 5_000)).toEqual({ expiresIn: OTP_TTL_SECONDS, resendIn: OTP_RESEND_SECONDS });
  });
});

describe('formatCountdown', () => {
  it('định dạng mm:ss', () => {
    expect(formatCountdown(300)).toBe('05:00');
    expect(formatCountdown(272)).toBe('04:32');
    expect(formatCountdown(59)).toBe('00:59');
    expect(formatCountdown(0)).toBe('00:00');
  });
});
