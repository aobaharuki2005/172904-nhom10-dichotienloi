// Thư viện dùng chung cho kiểm thử tương tác hỏi–đáp (xem AGENTS.md "Phương pháp kiểm thử tương tác hỏi–đáp"). Chỉ dùng cho dev, gọi API thật.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const API = (process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:58080') + '/it4788/v1';
export const EMAIL = process.env.TEST_EMAIL ?? 'hieu@example.com';
export const PASSWORD = process.env.TEST_PASSWORD ?? 'MatKhau123';
export const CTX_FILE = process.env.INTERACTIVE_CTX ?? path.join(here, '.ctx.json');

/** Đơn vị cơ sở cố định của backend. */
export const UNIT = { g: '00000000-0000-7000-8000-000000000011', kg: '00000000-0000-7000-8000-000000000012', ml: '00000000-0000-7000-8000-000000000014', cai: '00000000-0000-7000-8000-000000000016' };

/** Ngày YYYY-MM-DD theo giờ Việt Nam, lệch `offset` ngày so với hôm nay. */
export function day(offset = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const d = new Date(parts + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

let token;
const deviceId = randomUUID();

export async function login(email = EMAIL, password = PASSWORD) {
  const res = await fetch(API + '/auth/login', {
    method: 'POST',
    headers: { 'X-App-Version': '1.0.0', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, deviceId, platform: 'android' }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`login ${email}: ${JSON.stringify(json)}`);
  token = json.data.accessToken;
  return json.data;
}

/** Gọi API đã đăng nhập; trả `{ status, json }` (không ném lỗi để kịch bản đọc được mã lỗi). Ghi tự gắn Idempotency-Key. */
export async function call(method, p, { body, query, ifMatch, key } = {}) {
  const headers = { 'X-App-Version': '1.0.0', Authorization: 'Bearer ' + token, Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['Idempotency-Key'] = key ?? randomUUID();
  if (ifMatch !== undefined) headers['If-Match'] = `"${ifMatch}"`;
  const qs = query ? '?' + new URLSearchParams(query) : '';
  const res = await fetch(API + p + qs, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

export async function personalSpaceId() {
  const r = await call('GET', '/spaces');
  const list = r.json.data?.items ?? r.json.data ?? [];
  const p = list.find((s) => s.kind === 'personal');
  if (!p) throw new Error('Không thấy không gian Cá nhân');
  return p.id;
}

export async function familySpaceId() {
  const r = await call('GET', '/spaces');
  const f = (r.json.data?.items ?? []).find((s) => s.kind === 'family');
  if (!f) throw new Error('Tài khoản chưa ở nhóm gia đình');
  return f.id;
}

/** Gọi API và ném lỗi khi HTTP >= 300 (cho dựng dữ liệu). */
export async function must(method, p, opts) {
  const r = await call(method, p, opts);
  if (r.status >= 300) throw new Error(`${method} ${p}: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json.data;
}

/** Tìm thực phẩm dùng chung theo tên (không phân biệt hoa thường) bằng tìm kiếm Q01. */
export async function findFood(spaceId, name) {
  const r = await call('GET', `/spaces/${spaceId}/search`, { query: { q: name, limit: '20' } });
  const hit = (r.json.data?.items ?? []).find((i) => i.type === 'food' && i.name.toLowerCase() === name.toLowerCase());
  if (!hit) throw new Error(`Không thấy thực phẩm "${name}" (đã chạy npm run seed chưa?)`);
  return hit.id;
}

/** Id đơn vị theo tên trong danh mục ("quả", "bìa", "kg"…). */
export async function unitId(name) {
  const r = await call('GET', '/catalog');
  const u = (r.json.data?.units ?? []).find((x) => x.name === name);
  if (!u) throw new Error(`Không thấy đơn vị "${name}"`);
  return u.id;
}

export function loadCtx() {
  if (!fs.existsSync(CTX_FILE)) throw new Error('Chưa có ngữ cảnh: chạy `node scripts/interactive/sandbox.mjs cook` trước');
  return JSON.parse(fs.readFileSync(CTX_FILE, 'utf8'));
}

export function saveCtx(ctx) {
  fs.writeFileSync(CTX_FILE, JSON.stringify(ctx, null, 2));
}

/** Ghi thêm một nhánh vào ngữ cảnh, giữ các nhánh của kịch bản khác. */
export function mergeCtx(key, value) {
  const cur = fs.existsSync(CTX_FILE) ? JSON.parse(fs.readFileSync(CTX_FILE, 'utf8')) : {};
  cur[key] = value;
  saveCtx(cur);
}

export const out = (label, value) => console.log(label, typeof value === 'string' ? value : JSON.stringify(value));
