#!/usr/bin/env node
// "Thiết bị B": thao tác API thật bằng cùng tài khoản trong lúc điện thoại còn hiện dữ liệu cũ (tạo tình huống xung đột).
//   node scripts/interactive/deviceB.mjs cook X            # xác nhận nấu món X (hoặc Y, hoặc mã món) → E04 trên điện thoại
//   node scripts/interactive/deviceB.mjs consume tomato 0.45 kg   # dùng bớt tồn kho một lô (tomato | eggs | mã lô) → E03
//   node scripts/interactive/deviceB.mjs discard "Cà chua" 0.2 spoiled   # bỏ một lô báo cáo (tên thực phẩm | mã lô) → số liệu UC21 đổi khi màn đang mở
//   node scripts/interactive/deviceB.mjs report waste       # B01–B03 (spending|consumption|waste) tóm tắt kỳ tháng này, để đối chiếu với màn
//   node scripts/interactive/deviceB.mjs status             # tủ và các món hôm nay
import { call, day, loadCtx, login, out } from './lib.mjs';

const [cmd, a, b, c] = process.argv.slice(2);
const ctx = loadCtx();
await login();
const sid = ctx.spaceId;

async function status() {
  const lots = (await call('GET', `/spaces/${sid}/lots`)).json.data?.lots ?? [];
  out('tủ:', lots.map((l) => [l.name, l.remainingQuantity, l.expiresOn, l.expiryState]));
  const meals = (await call('GET', `/spaces/${sid}/meals`, { query: { from: day(0), to: day(0) } })).json.data?.items ?? [];
  const mine = Object.entries(ctx.meals ?? {}).map(([k, m]) => [k, meals.find((x) => x.id === m.id)?.status, meals.find((x) => x.id === m.id)?.skippedStock]);
  out('món sandbox [tên, trạng thái, bỏ qua trừ kho]:', mine);
}

if (cmd === 'cook') {
  const m = ctx.meals?.[a] ?? { id: a, version: Number(b ?? 1) };
  const r = await call('POST', `/spaces/${sid}/meals/${m.id}/cook`, { body: {}, ifMatch: m.version });
  out(`B xác nhận nấu ${a}: HTTP`, `${r.status} alreadyCooked=${r.json.data?.alreadyCooked} trừ=${JSON.stringify(r.json.data?.deductions?.map((d) => d.quantity))}`);
  await status();
} else if (cmd === 'consume') {
  const lotId = ctx.lots?.[a] ?? a;
  const unit = ctx.units?.[c ?? 'kg'] ?? ctx.units?.kg;
  const r = await call('POST', `/spaces/${sid}/lots/${lotId}/consume`, { body: { quantity: Number(b).toFixed(2), unitId: unit, strategy: 'lot' } });
  out(`B dùng ${b} ${c ?? 'kg'} lô ${a}: HTTP`, r.status);
  await status();
} else if (cmd === 'discard') {
  const lots = (await call('GET', `/spaces/${sid}/lots`)).json.data?.lots ?? [];
  const lot = lots.find((l) => l.id === a) ?? lots.find((l) => l.name === a && l.remainingQuantity > 0);
  if (!lot) throw new Error(`Không thấy lô ${a} còn hàng`);
  const r = await call('POST', `/spaces/${sid}/lots/${lot.id}/discard`, { body: { quantity: Number(b).toFixed(2), unitId: lot.unitId, reason: c ?? 'spoiled' } });
  out(`B bỏ ${b} ${lot.name} (${c ?? 'spoiled'}): HTTP`, r.status);
} else if (cmd === 'report') {
  const now = new Date();
  const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const r = (await call('GET', `/spaces/${sid}/reports/${a ?? 'waste'}`, { query: { from, to: day(0), groupBy: 'week' } })).json.data ?? {};
  out(`báo cáo ${a ?? 'waste'} ${from}…${day(0)}:`, { totalCost: r.totalCost, lots: r.lots, unpricedLots: r.unpricedLots, cookedMeals: r.cookedMeals, wasteRate: r.wasteRate, empty: r.empty, reasons: r.reasons, top: r.topFoods?.map((t) => [t.name, t.quantity, t.totalCost]) });
} else if (cmd === 'status') {
  await status();
} else {
  console.error('Lệnh: cook <X|Y|mã món> | consume <tomato|eggs|mã lô> <lượng> [kg|qua] | discard <tên|mã lô> <lượng> [lý do] | report [spending|consumption|waste] | status');
  process.exit(1);
}
