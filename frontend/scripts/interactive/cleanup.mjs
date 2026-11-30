#!/usr/bin/env node
// Dọn sandbox: tiêu hết mọi lô trong không gian Cá nhân (P05, không tính là lãng phí), xóa món Dự kiến và công thức "Thử …".
// Món Đã nấu không xóa được và nhật ký tiêu thụ còn lại: ghi vào nhật kí "dữ liệu thử còn sót" của pha.
import { call, day, login, out, personalSpaceId } from './lib.mjs';

await login();
const sid = await personalSpaceId();
const lots = (await call('GET', `/spaces/${sid}/lots`)).json.data?.lots ?? [];
for (const l of lots) {
  const r = await call('POST', `/spaces/${sid}/lots/${l.id}/consume`, { body: { quantity: l.remainingQuantity.toFixed(2), unitId: l.unitId, strategy: 'lot' } });
  out(`tiêu hết ${l.name} ${l.remainingQuantity}:`, r.status);
}
const meals = (await call('GET', `/spaces/${sid}/meals`, { query: { from: day(-3), to: day(7) } })).json.data?.items ?? [];
for (const m of meals.filter((x) => x.status === 'planned' && x.name.startsWith('Thử'))) out(`xóa món ${m.name}:`, (await call('DELETE', `/spaces/${sid}/meals/${m.id}`)).status);
const recipes = (await call('GET', `/spaces/${sid}/recipes`, { query: { source: 'space', limit: '100' } })).json.data?.items ?? [];
for (const r of recipes.filter((x) => x.name.startsWith('Thử'))) out(`xóa công thức ${r.name}:`, (await call('DELETE', `/spaces/${sid}/recipes/${r.id}`)).status);
console.log('Xong. Món Đã nấu của sandbox (nếu có) vẫn còn trong lịch Cá nhân.');
