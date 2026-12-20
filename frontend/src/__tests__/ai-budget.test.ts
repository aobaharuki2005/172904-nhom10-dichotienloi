import { AI_BUDGET_OPTIONS, AI_PREFERENCE_LIMIT, aiBudgetSuffix, aiRequestText, aiTextLimit } from '@/features/plan/suggestions';

describe('ngân sách gợi ý AI', () => {
  it('có các mốc ngân sách mỗi phần', () => {
    expect(AI_BUDGET_OPTIONS.map((o) => o.label)).toEqual(['Không giới hạn', '30.000 ₫', '50.000 ₫', '80.000 ₫', '100.000 ₫']);
  });

  it('ghép ngân sách vào yêu cầu, bỏ khoảng trắng thừa', () => {
    expect(aiBudgetSuffix(0)).toBe('');
    expect(aiBudgetSuffix(50000)).toBe('Ngân sách khoảng 50.000 ₫ mỗi phần.');
    expect(aiRequestText('  Món chay  ', 0)).toBe('Món chay');
    expect(aiRequestText('Món chay', 50000)).toBe('Món chay Ngân sách khoảng 50.000 ₫ mỗi phần.');
    expect(aiRequestText('', 50000)).toBe('Ngân sách khoảng 50.000 ₫ mỗi phần.');
  });

  it('giữ tổng yêu cầu trong giới hạn 300 ký tự', () => {
    const suffix = aiBudgetSuffix(100000);
    const limit = aiTextLimit(100000);
    expect(AI_PREFERENCE_LIMIT).toBe(300);
    expect(limit).toBe(AI_PREFERENCE_LIMIT - suffix.length - 1);
    expect(aiTextLimit(0)).toBe(AI_PREFERENCE_LIMIT);
    const out = aiRequestText('ă'.repeat(500), 100000);
    expect(out.length).toBeLessThanOrEqual(AI_PREFERENCE_LIMIT);
    expect(out.endsWith(suffix)).toBe(true);
  });
});
