import { AI_BUDGET_OPTIONS, AI_PREFERENCE_LIMIT, budgetStatus, referenceCostLabel } from '@/features/plan/suggestions';

describe('ngân sách gợi ý AI', () => {
  it('có các mốc ngân sách mỗi phần', () => {
    expect(AI_PREFERENCE_LIMIT).toBe(300);
    expect(AI_BUDGET_OPTIONS.map((o) => o.label)).toEqual(['Không giới hạn', '30.000 ₫', '50.000 ₫', '80.000 ₫', '100.000 ₫']);
  });

  it('so chi phí tham khảo đầy đủ với ngân sách', () => {
    const cost = { perServing: 35000, pricedLines: 2, totalLines: 2 };
    expect(budgetStatus(cost, 50000)).toEqual({ tone: 'green', label: 'Trong ngân sách 50.000 ₫/phần' });
    expect(budgetStatus(cost, 30000)).toEqual({ tone: 'amber', label: 'Vượt ngân sách khoảng 5.000 ₫/phần' });
    expect(budgetStatus({ ...cost, perServing: 50000 }, 50000)?.tone).toBe('green');
  });

  it('không khẳng định chắc chắn khi mới có một phần nguyên liệu được tính giá', () => {
    const partial = { perServing: 20000, pricedLines: 1, totalLines: 3 };
    expect(budgetStatus(partial, 50000)).toEqual({ tone: 'gray', label: 'Trong ngân sách theo 1/3 nguyên liệu có giá' });
    expect(budgetStatus(partial, 10000)).toEqual({ tone: 'amber', label: 'Có thể vượt ngân sách (1/3 nguyên liệu có giá)' });
  });

  it('bỏ qua khi không chọn ngân sách hoặc chưa có ước tính', () => {
    const cost = { perServing: 20000, pricedLines: 2, totalLines: 2 };
    expect(budgetStatus(cost, 0)).toBeNull();
    expect(budgetStatus(cost, undefined)).toBeNull();
    expect(budgetStatus(undefined, 50000)).toBeNull();
  });

  it('nhãn chi phí tham khảo nêu rõ số dòng có giá khi thiếu', () => {
    expect(referenceCostLabel({ perServing: 35000, pricedLines: 4, totalLines: 5 })).toBe('Chi phí tham khảo: 35.000 ₫/phần · 4/5 nguyên liệu có giá');
    expect(referenceCostLabel({ perServing: 15000, pricedLines: 2, totalLines: 2 })).toBe('Chi phí tham khảo: 15.000 ₫/phần');
  });
});
