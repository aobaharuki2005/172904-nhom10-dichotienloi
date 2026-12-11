#!/usr/bin/env node
// Dựng dữ liệu thử trong không gian Cá nhân của tài khoản dev (không đụng nhóm Gia đình).
// Dùng: node scripts/interactive/sandbox.mjs cook    # kịch bản xác nhận nấu (UC19): 2 món Dự kiến hôm nay + tồn kho đủ cho một món
// Kết quả ghi vào scripts/interactive/.ctx.json (gitignore) để deviceB.mjs, status.mjs, cleanup.mjs dùng lại.
import { call, day, familySpaceId, findFood, loadCtx, login, mergeCtx, must, out, personalSpaceId, saveCtx, UNIT, unitId } from './lib.mjs';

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
} else if (scenario === 'report') {
  // Dữ liệu cho UC21/UC22 ở không gian Cá nhân: lô có giá (qua danh sách mua → mua → cất vào tủ) ở nhiều tuần, lô không giá, bỏ đi đủ ba lý do, dùng lô.
  const bo = await unitId('bó');
  const hop = await unitId('hộp');
  const qua = await unitId('quả');
  // Mỗi mục: lô có giá mua hôm nay (xem ghi chú bên dưới).
  const specs = [
    { food: 'Cà chua', unit: UNIT.kg, qty: '2.00', price: 25000, ago: 20 },
    { food: 'Thịt ba chỉ', unit: UNIT.kg, qty: '1.00', price: 120000, ago: 13 },
    { food: 'Rau muống', unit: bo, qty: '4.00', price: 8000, ago: 13 },
    { food: 'Sữa tươi', unit: hop, qty: '6.00', price: 12000, ago: 6 },
    { food: 'Trứng gà', unit: qua, qty: '10.00', price: 3500, ago: 6 },
    { food: 'Cà chua', unit: UNIT.kg, qty: '1.00', price: 30000, ago: 1 },
    { food: 'Rau muống', unit: bo, qty: '2.00', price: 9000, ago: 0 },
  ];
  const lots = [];
  for (const sp of specs) {
    const foodId = await findFood(sid, sp.food);
    const l = await call('POST', `/spaces/${sid}/shopping-lists`, { body: { name: `Thử báo cáo ${sp.food}`, plannedDate: day(0) } });
    if (l.status >= 300) throw new Error(`list: ${JSON.stringify(l.json)}`);
    const it = await call('POST', `/spaces/${sid}/shopping-lists/${l.json.data.id}/items`, { body: { foodId, unitId: sp.unit, quantity: sp.qty } });
    if (it.status >= 300) throw new Error(`item: ${JSON.stringify(it.json)}`);
    const pu = await call('POST', `/spaces/${sid}/shopping-items/purchase`, { body: { items: [{ itemId: it.json.data.id }] } });
    if (pu.status >= 300) throw new Error(`purchase: ${JSON.stringify(pu.json)}`);
    const cur = pu.json.data.results[0].current;
    const pa = await call('PATCH', `/spaces/${sid}/shopping-items/${cur.id}`, { body: { unitPrice: sp.price }, ifMatch: cur.version });
    if (pa.status >= 300) throw new Error(`price: ${JSON.stringify(pa.json)}`);
    const st = await call('POST', `/spaces/${sid}/shopping-items/stock`, { body: { items: [{ itemId: cur.id, foodId, storageLocation: 'chill', expiresOn: day(5) }] } });
    if (st.status >= 300) throw new Error(`stock: ${JSON.stringify(st.json)}`);
    lots.push({ food: sp.food, listId: l.json.data.id, itemId: cur.id, stock: st.json.data.results[0] });
  }
  // Lô không giá (BR21): nhập tay, không qua danh sách mua.
  // Backend không cho ngày dự kiến ở quá khứ nên mọi lô có giá đều mua "hôm nay"; chỉ lô nhập tay mới lùi được ngày mua (và không có giá).
  const unpriced = [];
  for (const [food, unit, qty, ago] of [['Đậu phụ', await unitId('bìa'), '3.00', 2], ['Cà chua', UNIT.kg, '1.00', 9], ['Rau muống', bo, '2.00', 16]]) unpriced.push(await lot(await findFood(sid, food), unit, qty, day(4), day(-ago)));
  saveCtx({ scenario, spaceId: sid, lots, unpricedLots: unpriced });
  out('Đã dựng kịch bản report:', loadCtx());
} else if (scenario === 'shopping') {
  // UC08/UC09 ở Nhóm Gia đình (Hiếu là trưởng nhóm): danh sách "Thử mua lập" (Đang lập) và "Thử mua đi chợ" (có một mặt hàng đã cất tủ).
  const fid = await familySpaceId();
  const bo = await unitId('bó');
  const qua = await unitId('quả');
  const hop = await unitId('hộp');
  const food = async (n) => findFood(fid, n);
  const list = (name, offset) => must('POST', `/spaces/${fid}/shopping-lists`, { body: { name, plannedDate: day(offset) } });
  const item = (listId, body) => must('POST', `/spaces/${fid}/shopping-lists/${listId}/items`, { body });
  const draft = await list('Thử mua lập', 3);
  const a = {
    tomato: await item(draft.id, { foodId: await food('Cà chua'), unitId: UNIT.kg, quantity: '1.00' }),
    spinach: await item(draft.id, { foodId: await food('Rau muống'), unitId: bo, quantity: '2.00' }),
    herbs: await item(draft.id, { name: 'Rau thơm các loại', unitId: bo, quantity: '1.00' }),
    eggs: await item(draft.id, { foodId: await food('Trứng gà'), unitId: qua, quantity: '10.00' }),
    pork: await item(draft.id, { foodId: await food('Thịt ba chỉ'), unitId: UNIT.kg, quantity: '0.50' }),
  };
  const going = await list('Thử mua đi chợ', 1);
  const scallion = await item(going.id, { foodId: await food('Hành lá'), unitId: bo, quantity: '1.00' });
  const milk = await item(going.id, { foodId: await food('Sữa tươi'), unitId: hop, quantity: '2.00' });
  const bought = (await must('POST', `/spaces/${fid}/shopping-items/purchase`, { body: { items: [{ itemId: scallion.id }] } })).results[0].current;
  const stocked = (await must('POST', `/spaces/${fid}/shopping-items/stock`, { body: { items: [{ itemId: bought.id, foodId: bought.foodId, storageLocation: 'crisper' }] } })).results[0];
  mergeCtx('shopping', { spaceId: fid, draft: { id: draft.id, items: Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v.id])) }, going: { id: going.id, scallion: scallion.id, milk: milk.id, scallionLot: stocked.lotId ?? stocked.lot?.id ?? null } });
  out('Đã dựng kịch bản shopping:', loadCtx().shopping);
} else if (scenario === 'stock') {
  // UC11-A ở Nhóm Gia đình: "Thử cất A" (Cà chua, Thịt ba chỉ, Sữa tươi Đã mua; "Rau thơm các loại" tên tự do chưa mua để người thực hiện đánh dấu mặt hàng cuối) và "Thử cất B" (Cá lóc, dùng cho E04 hai thiết bị).
  const fid = await familySpaceId();
  const bo = await unitId('bó');
  const hop = await unitId('hộp');
  const mk = async (name, specs) => {
    const l = await must('POST', `/spaces/${fid}/shopping-lists`, { body: { name, plannedDate: day(0) } });
    const ids = {};
    for (const [key, body] of specs) ids[key] = (await must('POST', `/spaces/${fid}/shopping-lists/${l.id}/items`, { body })).id;
    await must('POST', `/spaces/${fid}/shopping-items/purchase`, { body: { items: Object.values(ids).slice(0, -1).map((itemId) => ({ itemId })) } });
    return { id: l.id, items: ids };
  };
  const food = async (n) => findFood(fid, n);
  const A = await mk('Thử cất C', [
    ['tomato', { foodId: await food('Cà chua'), unitId: UNIT.kg, quantity: '1.00' }],
    ['pork', { foodId: await food('Thịt ba chỉ'), unitId: UNIT.kg, quantity: '0.50' }],
    ['milk', { foodId: await food('Sữa tươi'), unitId: hop, quantity: '2.00' }],
    ['herbs', { name: 'Rau thơm các loại', unitId: bo, quantity: '1.00' }],
  ]);
  const B = await mk('Thử cất D', [['fish', { foodId: await food('Cá lóc'), unitId: UNIT.g, quantity: '500.00' }], ['eggs', { foodId: await food('Trứng gà'), unitId: await unitId('quả'), quantity: '6.00' }]]);
  mergeCtx('stock', { spaceId: fid, A, B });
  out('Đã dựng kịch bản stock:', loadCtx().stock);
} else {
  console.error(`Kịch bản không có: ${scenario} (hiện có: cook, report, shopping, stock)`);
  process.exit(1);
}
