#!/usr/bin/env node
// Dev/staging only. Uses the seeded admin and demo member through the regular API.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { call, login } from './interactive/lib.mjs';

const templatePath = '/admin/recipe-templates';
const replaceImages = new Set((process.env.DEMO_REPLACE_IMAGE_IDS ?? '').split(',').filter(Boolean));
const shouldAttach = (id) => !id || replaceImages.has(id);
function stableKey(...parts) {
  const hash = createHash('sha256');
  for (const part of parts) hash.update(part);
  const hex = hash.digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

async function list(path, query = {}) {
  const items = [];
  let cursor;
  do {
    const res = await call('GET', path, { query: { ...query, limit: '100', ...(cursor ? { cursor } : {}) } });
    if (res.status >= 300) throw new Error(`GET ${path}: ${res.status} ${JSON.stringify(res.json)}`);
    const page = res.json.data ?? {};
    items.push(...(Array.isArray(page) ? page : page.items ?? []));
    cursor = page.nextCursor || res.json.meta?.nextCursor || undefined;
  } while (cursor);
  return items;
}

async function attachImage(purpose, target, file) {
  const bytes = await readFile(new URL(`./demo-food-images/${file}.jpg`, import.meta.url));
  const key = stableKey('demo-food-image-v1:', purpose, target, bytes);
  const grant = await mustRetry('POST', '/media/upload-urls', {
    key, body: { purpose, targetId: target, contentType: 'image/jpeg', size: bytes.length },
  });
  let download = await call('GET', `/media/${grant.objectId}`);
  if (download.status !== 200) {
    const uploaded = await fetch(grant.uploadUrl, { method: 'PUT', headers: grant.headers, body: bytes });
    if (!uploaded.ok) throw new Error(`PUT ảnh ${file} HTTP ${uploaded.status}`);
    await mustRetry('POST', `/media/${grant.objectId}/complete`, { key: stableKey('complete:', grant.objectId) });
    download = await call('GET', `/media/${grant.objectId}`);
  }
  if (download.status !== 200) throw new Error(`Không mở được ảnh ${file}`);
  const downloaded = await fetch(download.json.data.downloadUrl);
  const data = new Uint8Array(await downloaded.arrayBuffer());
  if (!downloaded.ok || data[0] !== 0xff || data[1] !== 0xd8) throw new Error(`Ảnh ${file} chưa đọc được từ kho media`);
  return grant.objectId;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Gọi API có thử lại khi gặp giới hạn tần suất hoặc lỗi máy chủ tạm thời. */
async function mustRetry(method, p, opts) {
  for (let attempt = 0; ; attempt++) {
    const r = await call(method, p, opts);
    if (r.status < 300) return r.json.data;
    if ((r.status === 429 || r.status >= 500) && attempt < 8) {
      await sleep(Math.min(15000, 1000 * 2 ** attempt));
      continue;
    }
    throw new Error(`${method} ${p}: ${r.status} ${JSON.stringify(r.json)}`);
  }
}

function recipeInput(recipe, name, imageObjectId) {
  const { servings, mealSlot, cookMinutes, steps, notes, ingredients } = recipe;
  return { name, servings, mealSlot, cookMinutes, steps, notes, ingredients, ...(imageObjectId ? { imageObjectId } : {}) };
}

await login(process.env.DEMO_ADMIN_EMAIL ?? 'admin@example.com', process.env.DEMO_ADMIN_PASSWORD);
const catalog = await mustRetry('GET', '/catalog');
const units = new Map(catalog.units.map(({ name, id }) => [name, id]));
const foods = new Map((await list('/admin/foods')).filter(food => food.scope === 'global' && food.status === 'active').map(food => [food.name, food]));
const recipeNames = new Set(recipes.map(([name]) => name));
const foodHints = new Map();
for (const [, , , lines] of recipes) for (const [name, , unit] of lines) if (!foodHints.has(name)) foodHints.set(name, unit);
for (const name of photos.keys()) if (!recipeNames.has(name) && !foodHints.has(name)) foodHints.set(name, 'g');
for (const unit of new Set(foodHints.values())) {
  if (units.has(unit)) continue;
  const created = await mustRetry('POST', '/admin/units', {
    key: stableKey('demo-cooking-unit:', unit),
    body: { name: unit, dimension: 'count', factorToBase: 1 },
  });
  units.set(unit, created.id);
  console.log(`Đơn vị mẫu ${unit}`);
}
const vegCategory = foods.get('Cà chua')?.category_id ?? foods.get('Rau cải')?.category_id;
const otherCategory = foods.get('Cá lóc')?.category_id ?? foods.get('Đậu phụ')?.category_id ?? vegCategory;
for (const [name, unit] of foodHints) {
  if (foods.has(name)) continue;
  const created = await mustRetry('POST', '/admin/foods', {
    key: stableKey('demo-cooking:', name),
    body: {
      name,
      categoryId: CRISPER.has(name) ? vegCategory : otherCategory,
      defaultUnitId: units.get(unit) ?? units.get('g'),
      defaultLocation: locationFor(name),
    },
  });
  foods.set(name, created);
  console.log(`Thực phẩm mẫu ${name}`);
}
for (const [name, file] of photos) {
  const food = foods.get(name);
  if (food) console.log(`Ảnh nguyên liệu ${name} · ${await attachImage('food', food.id, file)}`);
}

const templates = new Map((await list(templatePath)).map(recipe => [recipe.name, recipe]));
for (const [name, mealSlot, cookMinutes, lines, steps] of recipes) {
  let recipe = templates.get(name);
  if (!recipe) {
    const ingredients = lines.map(([food, quantity, unit]) => {
      const foodId = foods.get(food)?.id;
      const unitId = units.get(unit);
      if (!foodId || !unitId) throw new Error(`Thiếu danh mục ${food} hoặc đơn vị ${unit}`);
      return { foodId, unitId, quantity };
    });
    recipe = await mustRetry('POST', templatePath, {
      key: stableKey('demo-template-v1:', name),
      body: { name, servings: 1, mealSlot, cookMinutes, steps, ingredients, status: 'published' },
    });
    console.log(`Công thức mẫu ${name}`);
  }
  if (recipe.status === 'published' && shouldAttach(recipe.imageObjectId) && photos.has(name)) {
    const image = await attachImage('recipe', recipe.id, photos.get(name));
    await mustRetry('PUT', `${templatePath}/${recipe.id}`, {
      ifMatch: recipe.version, body: { ...recipeInput(recipe, name, image), status: recipe.status },
    });
  }
}

await login();
for (const space of await list('/spaces')) {
  const pantry = await mustRetry('GET', `/spaces/${space.id}/lots/summary`);
  for (const food of pantry.groups) {
    if (!shouldAttach(food.imageObjectId) || !photos.has(food.name) || foods.get(food.name)?.id === food.foodId) continue;
    await attachImage('food', food.foodId, photos.get(food.name));
  }
  const path = `/spaces/${space.id}/recipes`;
  for (const recipe of await list(path, { source: 'space' })) {
    const name = recipe.name.replace(/ · Demo clip$/, '');
    if (!photos.has(name) || (!shouldAttach(recipe.imageObjectId) && name === recipe.name)) continue;
    const image = shouldAttach(recipe.imageObjectId) ? await attachImage('recipe', recipe.id, photos.get(name)) : recipe.imageObjectId;
    const updated = await mustRetry('PUT', `${path}/${recipe.id}`, {
      ifMatch: recipe.version, body: recipeInput(recipe, name, image),
    });
    if (updated.name !== name || updated.imageObjectId !== image) throw new Error(`Chưa cập nhật món ${name}`);
    console.log(`Ảnh món ${name} · ${updated.id}`);
  }
}
