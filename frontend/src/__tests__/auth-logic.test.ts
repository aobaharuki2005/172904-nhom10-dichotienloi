import { ApiError } from '@/api/errors';
import { classifyLoginError, pickInitialSpace } from '@/features/auth/login';

const http = (status: number, code: number) => new ApiError({ kind: 'http', status, code, message: 'm' });

describe('classifyLoginError', () => {
  it('ánh xạ mã lỗi A04 sang tình huống UC02', () => {
    expect(classifyLoginError(http(401, 3003))).toEqual({ kind: 'invalid' });
    expect(classifyLoginError(http(423, 3004))).toEqual({ kind: 'locked', minutes: 15 });
    expect(classifyLoginError(http(403, 3009))).toEqual({ kind: 'unverified' });
    expect(classifyLoginError(http(403, 3005))).toMatchObject({ kind: 'disabled' });
    expect(classifyLoginError(new ApiError({ kind: 'network', message: 'x' }))).toEqual({ kind: 'offline' });
    expect(classifyLoginError(new ApiError({ kind: 'timeout', message: 'x' }))).toEqual({ kind: 'offline' });
    expect(classifyLoginError(http(500, 9000))).toMatchObject({ kind: 'unknown' });
  });
});

describe('pickInitialSpace', () => {
  const sp = (id: string, kind: 'personal' | 'family') => ({ id, kind }) as never;
  const profile = (lastSpaceId: string | null) => ({ lastSpaceId }) as never;
  const spaces = [sp('p', 'personal'), sp('f', 'family'), sp('g', 'family')];

  it('ưu tiên không gian gần nhất còn tham gia', () => {
    expect(pickInitialSpace(profile('g'), spaces)).toBe('g');
  });
  it('ưu tiên lựa chọn đã nhớ trên máy hơn lastSpaceId; bỏ qua nếu không còn tham gia', () => {
    expect(pickInitialSpace(profile('p'), spaces, 'g')).toBe('g');
    expect(pickInitialSpace(profile('p'), spaces, 'đã-rời')).toBe('p');
  });
  it('không có thì chọn nhóm đầu tiên, rồi không gian cá nhân', () => {
    expect(pickInitialSpace(profile(null), spaces)).toBe('f');
    expect(pickInitialSpace(profile('x'), [sp('p', 'personal')])).toBe('p');
    expect(pickInitialSpace(profile(null), [])).toBeNull();
  });
});
