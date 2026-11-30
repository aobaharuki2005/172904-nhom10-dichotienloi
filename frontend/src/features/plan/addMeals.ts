import { addMeal, updateMeal, findDuplicate, type Meal, type NewMeal } from './plan';

export type DuplicateChoice = 'increase' | 'new';

/**
 * Thêm các món vào lịch; món đã có trong cùng bữa (E03) thì hỏi `ask`: tăng khẩu phần của món có sẵn (cộng dồn, tối đa 20) hoặc thêm một dòng mới.
 * `existing` là các món của bữa đó (đã nạp); món vừa thêm cũng được tính để tránh thêm trùng trong cùng lượt.
 */
export async function addWithDuplicates(
  spaceId: string,
  inputs: NewMeal[],
  existing: Meal[],
  ask: (duplicate: Meal, input: NewMeal) => Promise<DuplicateChoice>,
): Promise<{ created: number; increased: number }> {
  let created = 0;
  let increased = 0;
  const known = [...existing];
  for (const input of inputs) {
    const dup = findDuplicate(known, input);
    if (dup && (await ask(dup, input)) === 'increase') {
      const updated = await updateMeal(spaceId, dup, { servings: Math.min(20, dup.servings + input.servings) });
      known.splice(known.indexOf(dup), 1, updated);
      increased++;
      continue;
    }
    known.push(await addMeal(spaceId, input));
    created++;
  }
  return { created, increased };
}
