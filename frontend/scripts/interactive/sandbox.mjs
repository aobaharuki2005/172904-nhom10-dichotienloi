#!/usr/bin/env node
// Dựng dữ liệu thử trong không gian Cá nhân của tài khoản dev (không đụng nhóm Gia đình).
// Dùng: node scripts/interactive/sandbox.mjs cook    # kịch bản xác nhận nấu (UC19): 2 món Dự kiến hôm nay + tồn kho đủ cho một món
// Kết quả ghi vào scripts/interactive/.ctx.json (gitignore) để deviceB.mjs, status.mjs, cleanup.mjs dùng lại.
import { call, day, findFood, loadCtx, login, out, personalSpaceId, saveCtx, UNIT, unitId } from './lib.mjs';

const scenario = process.argv[2] ?? 'cook';
await login();
const sid = await personalSpaceId();

async function lot(foodId, unit, quantity, expiresOn, purchasedOn = day(-1)) {
  const r = await call('POST', `/spaces/${sid}/lots`, { body: { foodId, unitId: unit, quantity, storageLocation: 'chill', purchasedOn, expiresOn, ...(expiresOn < day(0) ? { confirmExpired: true } : {}) } });
  if (r.status >= 300) throw new Error(`lot: ${JSON.stringify(r.json)}`);
  return r.json.data.id;
}
async function recipe(name, ingredients) {
  const r = await call('POST', `/spaces/${sid}/recipes`, { body: { name, servings: 2, cookMinutes: 10, mealSlot: '', ingredients, steps: [], notes: '' } });
  if (r.status >= 300) throw new Error(`recipe: ${JSON.stringify(r.json)}`);
  return r.json.data.id;
}
async function meal(recipeId, mealSlot, servings = 2) {
  const r = await call('POST', `/spaces/${sid}/meals`, { body: { recipeId, date: day(0), mealSlot, servings } });
  if (r.status >= 300) throw new Error(`meal: ${JSON.stringify(r.json)}`);
  return { id: r.json.data.id, version: r.json.data.version };
}

if (scenario === 'cook') {
  const tomato = await findFood(sid, 'Cà chua');
  const egg = await findFood(sid, 'Trứng gà');
  const qua = await unitId('quả');
  const tomatoLot = await lot(tomato, UNIT.kg, '1.00', day(12));
  const eggLot = await lot(egg, qua, '4.00', day(9));
  const r = await recipe('Thử tương tác', [
    { foodId: tomato, unitId: UNIT.g, quantity: '500.00', optional: false },
    { foodId: egg, unitId: qua, quantity: '2.00', optional: false },
  ]);
  const x = await meal(r, 'breakfast');
  const y = await meal(r, 'lunch');
  saveCtx({ scenario, spaceId: sid, recipeId: r, lots: { tomato: tomatoLot, eggs: eggLot }, meals: { X: x, Y: y }, units: { kg: UNIT.kg, qua } });
  out('Đã dựng kịch bản cook:', loadCtx());
  console.log('\nMở trên điện thoại (không gian Cá nhân): ./scripts/interactive/adb.sh open "cook?mealId=<X hoặc Y>"');
} else {
  console.error(`Kịch bản không có: ${scenario} (hiện có: cook)`);
  process.exit(1);
}
