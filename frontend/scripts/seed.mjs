#!/usr/bin/env node
// Nạp dữ liệu mẫu (AGENTS.md "Dữ liệu mẫu") vào backend local qua API thật. Chỉ dùng cho dev.
// Chạy: `node scripts/seed.mjs` (cần backend, Mailpit, Docker). An toàn khi chạy lại: bỏ qua phần đã có.
// Ngày hạn dùng tính theo hôm nay (Asia/Ho_Chi_Minh), giữ đúng khoảng cách ngày như mẫu (08/12/2025 ↔ hôm nay).
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API = (process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:58080') + '/it4788/v1';
const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:58025';
const PASSWORD = 'MatKhau123';
const here = path.dirname(fileURLToPath(import.meta.url));

const USERS = {
  hieu: { email: 'hieu@example.com', fullName: 'Hiếu' },
  duc: { email: 'duc@example.com', fullName: 'Đức' },
  manh: { email: 'manh@example.com', fullName: 'Mạnh' },
  quan: { email: 'quan@example.com', fullName: 'Quân' },
  admin: { email: 'admin@example.com', fullName: 'Quản trị viên' },
};

function day(offset) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const d = new Date(parts + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

async function call(session, method, p, { body, query, ifMatch, auth = true } = {}) {
  const headers = { 'X-App-Version': '1.0.0', Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && session) headers.Authorization = `Bearer ${session.accessToken}`;
  if (auth && method !== 'GET') headers['Idempotency-Key'] = randomUUID();
  if (ifMatch !== undefined) headers['If-Match'] = `"${ifMatch}"`;
  const qs = query ? '?' + new URLSearchParams(query) : '';
  let res;
  let json;
  for (let attempt = 0; ; attempt++) {
    res = await fetch(API + p + qs, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    json = await res.json().catch(() => ({}));
    if (res.status !== 429 || attempt >= 6) break;
    const wait = Math.min(Number(res.headers.get('Retry-After')) || 10, 60);
    console.log(`  (429, chờ ${wait}s)`);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
  if (!res.ok) {
    const e = new Error(`${method} ${p} → ${res.status} ${json.code ?? ''} ${json.message ?? ''}`);
    e.status = res.status;
    e.code = json.code;
    throw e;
  }
  return json;
}

async function latestOtp(email) {
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    const id = list.messages?.[0]?.ID;
    if (id) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const code = String(msg.Text ?? '').match(/\b(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Không thấy OTP gửi tới ${email}`);
}

const devices = {};
async function login(key) {
  const u = USERS[key];
  devices[key] ??= randomUUID();
  const body = { email: u.email, password: PASSWORD, deviceId: devices[key], platform: 'android' };
  try {
    return (await call(null, 'POST', '/auth/login', { body, auth: false })).data;
  } catch (e) {
    if (e.code === 3005) return null;
    if (e.status !== 401 && e.status !== 403) throw e;
  }
  try {
    await call(null, 'POST', '/auth/register', {
      body: { fullName: u.fullName, email: u.email, password: PASSWORD, acceptTerms: true },
      auth: false,
    });
  } catch (e) {
    if (e.status !== 409) throw e;
  }
  const code = await latestOtp(u.email);
  const verified = await call(null, 'POST', '/auth/otp/verify', {
    body: { email: u.email, purpose: 'register', code, deviceId: devices[key], platform: 'android' },
    auth: false,
  });
  console.log(`  + tài khoản ${u.email}`);
  return verified.data;
}

function setRole(email, role) {
  execFileSync(path.join(here, 'make-admin.sh'), [email, role], { stdio: 'pipe' });
}

const items = (r) => r.data?.items ?? r.data ?? [];

async function main() {
  console.log('Tài khoản');
  const s = {};
  for (const k of ['hieu', 'duc', 'manh', 'quan', 'admin']) s[k] = await login(k);
  setRole(USERS.admin.email, 'admin');
  s.admin = await login('admin');

  console.log('Danh mục dùng chung (quản trị viên)');
  const catalog = (await call(s.hieu, 'GET', '/catalog')).data;
  const cat = Object.fromEntries(catalog.categories.map((c) => [c.name, c.id]));
  const unit = Object.fromEntries(catalog.units.map((x) => [x.name, x.id]));
  for (const name of ['bó', 'bìa', 'hộp', 'quả']) {
    if (unit[name]) continue;
    const r = await call(s.admin, 'POST', '/admin/units', { body: { name, dimension: 'count', factorToBase: 1 } });
    unit[name] = r.data.id;
    console.log(`  + đơn vị ${name}`);
  }
  const RC = cat['Rau củ'];
  const KH = cat['Thực phẩm khác'];
  const FOODS = [
    ['Cà chua', RC, 'kg', 'crisper'], ['Rau muống', RC, 'bó', 'crisper'], ['Hành lá', RC, 'bó', 'crisper'],
    ['Giá đỗ', RC, 'g', 'crisper'], ['Đậu phụ', KH, 'bìa', 'chill'], ['Cá lóc', KH, 'g', 'chill'],
    ['Cá basa', KH, 'g', 'chill'], ['Dứa', KH, 'g', 'chill'], ['Sữa tươi', KH, 'hộp', 'door'],
    ['Thịt ba chỉ', KH, 'kg', 'chill'], ['Trứng gà', KH, 'quả', 'door'], ['Nước mắm', KH, 'ml', 'pantry_shelf'],
    ['Gạo', KH, 'kg', 'pantry_shelf'], ['Me', KH, 'g', 'pantry_shelf'], ['Bánh mì', KH, 'cái', 'pantry_shelf'],
  ];
  const existing = new Map();
  for (const f of items(await call(s.admin, 'GET', '/admin/foods', { query: { limit: '100' } }))) existing.set(f.name, f.id);
  const food = { 'Cà rốt': existing.get('Cà rốt') };
  for (const [name, categoryId, u, defaultLocation] of FOODS) {
    if (existing.has(name)) {
      food[name] = existing.get(name);
      continue;
    }
    const r = await call(s.admin, 'POST', '/admin/foods', {
      body: { name, categoryId, defaultUnitId: unit[u], defaultLocation, shelfLives: { [defaultLocation]: 7 } },
    });
    food[name] = r.data.id;
    console.log(`  + thực phẩm ${name}`);
  }

  console.log('Nhóm Gia đình');
  let spaces = items(await call(s.hieu, 'GET', '/spaces'));
  let family = spaces.find((x) => x.kind === 'family' && x.name === 'Nhóm Gia đình');
  if (family) {
    console.log('  đã có nhóm, bỏ qua dữ liệu nhóm');
  } else {
    const created = (await call(s.hieu, 'POST', '/spaces', { body: { name: 'Nhóm Gia đình' } })).data;
    const sid = created.id;
    const invite = (await call(s.hieu, 'POST', `/spaces/${sid}/invites`, { body: {} })).data;
    for (const k of ['duc', 'manh']) await call(s[k], 'POST', '/spaces/join', { body: { code: invite.code } });
    console.log(`  + nhóm ${sid}, mã mời ${invite.code}, 3 thành viên`);
    await seedFamily(s.hieu, sid, food, unit);
  }

  family = items(await call(s.hieu, 'GET', '/spaces')).find((x) => x.kind === 'family' && x.name === 'Nhóm Gia đình');
  await seedHistory(s, family.id, food, unit);

  console.log('Tài khoản bị khóa (Quân)');
  const users = items(await call(s.admin, 'GET', '/admin/users', { query: { q: USERS.quan.email } }));
  const quan = users.find((u) => u.email === USERS.quan.email);
  if (quan && quan.status !== 'disabled') {
    await call(s.admin, 'PATCH', `/admin/users/${quan.id}`, { body: { status: 'disabled', lockReason: 'Dữ liệu mẫu' }, ifMatch: quan.version });
    console.log('  + đã khóa');
  }

  console.log(`\nXong. Mật khẩu mọi tài khoản mẫu: ${PASSWORD}`);
  console.log('Lan (lan@example.com) không nạp sẵn: đăng ký bằng app để thử UC01/UC06-B.');
}

/** unitPrice là giá theo đơn vị; thành tiền = số lượng thực tế × đơn giá. */
async function seedHistory(s, sid, food, unit) {
  const base = `/spaces/${sid}`;
  const existing = (await call(s.hieu, 'GET', `${base}/shopping-lists`, { query: { status: 'completed', limit: '1' } })).data.lists;
  if (existing.length) return;
  console.log('Lịch sử mua sắm (2 danh sách hoàn tất)');
  const mk = async (who, name, lines) => {
    const list = (await call(s.hieu, 'POST', `${base}/shopping-lists`, { body: { name, plannedDate: day(0) } })).data;
    const itemIds = [];
    for (const [item, quantity, u, price] of lines) {
      const r = await call(s.hieu, 'POST', `${base}/shopping-lists/${list.id}/items`, { body: { foodId: food[item], unitId: unit[u], quantity } });
      itemIds.push({ itemId: (r.data.item ?? r.data).id, unitPrice: price });
    }
    await call(who, 'POST', `${base}/shopping-items/purchase`, { body: { items: itemIds } });
  };
  await mk(s.hieu, 'Đi chợ cuối tuần', [['Thịt ba chỉ', 0.5, 'kg', 130000], ['Rau muống', 2, 'bó', 10000], ['Cà chua', 1, 'kg', 25000], ['Trứng gà', 10, 'quả', 3000]]);
  await mk(s.duc, 'Chợ giữa tuần', [['Gạo', 10, 'kg', 25000], ['Nước mắm', 500, 'ml', 80], ['Sữa tươi', 2, 'hộp', 18000]]);
}

async function seedFamily(hieu, sid, food, unit) {
  const base = `/spaces/${sid}`;
  const post = (p, body) => call(hieu, 'POST', base + p, { body });

  console.log('  Tủ lạnh (9 lô)');
  const lots = [
    ['Đậu phụ', 2, 'bìa', 'chill', -1], ['Cá lóc', 500, 'g', 'chill', 1], ['Cà chua', 0.4, 'kg', 'crisper', 1],
    ['Cà chua', 0.6, 'kg', 'crisper', 6], ['Dứa', 200, 'g', 'chill', 2], ['Sữa tươi', 2, 'hộp', 'door', 2],
    ['Thịt ba chỉ', 0.5, 'kg', 'chill', 3], ['Rau muống', 2, 'bó', 'crisper', 4], ['Trứng gà', 10, 'quả', 'door', 7],
  ];
  for (const [name, quantity, u, storageLocation, off] of lots) {
    await post('/lots', {
      foodId: food[name], unitId: unit[u], quantity, storageLocation,
      purchasedOn: day(-3), expiresOn: day(off), confirmExpired: off < 0,
    });
  }

  console.log('  Danh sách mua sắm (3)');
  const mkList = async (name, plannedDate, lines) => {
    const list = (await post('/shopping-lists', { name, ...(plannedDate && { plannedDate }) })).data;
    const ids = {};
    for (const [item, quantity, u] of lines) {
      const r = await post(`/shopping-lists/${list.id}/items`, { foodId: food[item], unitId: unit[u], quantity });
      ids[item] = (r.data.item ?? r.data).id;
    }
    return { list, ids };
  };
  const a = await mkList('Đi chợ cuối tuần', day(5), [['Rau muống', 2, 'bó'], ['Thịt ba chỉ', 0.5, 'kg'], ['Cà chua', 1, 'kg']]);
  await post('/shopping-items/purchase', {
    items: [{ itemId: a.ids['Thịt ba chỉ'], unitPrice: 120000 }, { itemId: a.ids['Cà chua'], unitPrice: 25000 }],
  });
  const b = await mkList('Chợ đầu tuần', day(0), [['Nước mắm', 1, 'ml'], ['Gạo', 5, 'kg'], ['Hành lá', 1, 'bó']]);
  await post('/shopping-items/purchase', { items: [{ itemId: b.ids['Hành lá'], unitPrice: 10000 }] });
  await mkList(`Mua cho tuần ${day(0)} – ${day(6)}`, null, [['Cá basa', 500, 'g'], ['Cá lóc', 500, 'g'], ['Me', 30, 'g'], ['Cà rốt', 300, 'g']]);

  console.log('  Công thức và lịch bữa ăn');
  const recipe = async (name, servings, mealSlot, cookMinutes, ing, steps) =>
    (await post('/recipes', {
      name, servings, mealSlot, cookMinutes, steps,
      ingredients: ing.map(([f, quantity, u, optional]) => ({ foodId: food[f], unitId: unit[u], quantity, ...(optional && { optional: true }) })),
    })).data;
  const canh = await recipe('Canh chua cá lóc', 2, 'lunch', 30, [
    ['Cá lóc', 250, 'g'], ['Dứa', 100, 'g'], ['Cà chua', 150, 'g'], ['Me', 15, 'g'], ['Giá đỗ', 50, 'g', true],
  ], [
    'Rửa sạch cà chua rồi bổ múi cà chua.',
    'Cắt miếng dứa và chuẩn bị cá lóc đã sơ chế.',
    'Bật bếp và đun sôi nước.',
    'Hòa tan me với nước nóng, lọc bỏ bã.',
    'Cho cá lóc, dứa và cà chua vào nồi; nấu chín cá lóc.',
    'Nêm nếm, thêm giá đỗ nếu dùng rồi tắt bếp.',
    'Múc canh ra tô.',
  ]);
  const trung = await recipe('Trứng xào cà chua', 3, 'lunch', 15, [['Trứng gà', 3, 'quả'], ['Cà chua', 200, 'g']], [
    'Rửa sạch cà chua rồi thái hạt lựu cà chua.',
    'Đập trứng gà vào bát rồi đánh trứng gà.',
    'Làm nóng chảo và thêm dầu.',
    'Xào cà chua trên lửa vừa, sau đó cho trứng gà vào đảo đều đến khi trứng chín.',
    'Tắt bếp rồi bày ra đĩa.',
  ]);
  const thit = await recipe('Thịt kho', 4, 'dinner', 60, [['Thịt ba chỉ', 500, 'g'], ['Nước mắm', 30, 'ml']], [
    'Cắt khúc thịt ba chỉ rồi ướp gia vị với nước mắm.',
    'Áp chảo thịt ba chỉ rồi thêm nước.',
    'Hạ lửa nhỏ và kho thịt ba chỉ đến khi chín mềm.',
    'Tắt bếp rồi bày ra đĩa.',
  ]);
  void canh;
  const bm = await recipe('Bánh mì', 1, 'breakfast', 5, [['Bánh mì', 1, 'cái']], ['Cắt đôi bánh mì.', 'Bày ra đĩa.']);
  const banhMi = (await post('/meals', { recipeId: bm.id, date: day(0), mealSlot: 'breakfast', servings: 1 })).data;
  await post('/meals', { recipeId: trung.id, date: day(0), mealSlot: 'lunch', servings: 3 });
  await post('/meals', { recipeId: thit.id, date: day(0), mealSlot: 'dinner', servings: 4 });
  await call(hieu, 'POST', `${base}/meals/${banhMi.id}/cook`, { body: { skipStock: true }, ifMatch: banhMi.version });
}

main().catch((e) => {
  console.error('\nLỗi:', e.message);
  process.exit(1);
});
