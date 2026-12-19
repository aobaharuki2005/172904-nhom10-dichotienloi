#!/usr/bin/env node
// Dev/staging only. Uses the seeded admin and demo member through the regular API.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { call, login, must } from './interactive/lib.mjs';

const templatePath = '/admin/recipe-templates';
const replaceImages = new Set((process.env.DEMO_REPLACE_IMAGE_IDS ?? '').split(',').filter(Boolean));
const shouldAttach = (id) => !id || replaceImages.has(id);
const photos = new Map([
  ['Rau muống', 'rau-muong'], ['Rau cải', 'rau-cai'], ['Cà chua', 'ca-chua'],
  ['Trứng gà', 'trung-ga'], ['Thịt ba chỉ', 'thit-ba-chi'], ['Cà rốt', 'ca-rot'],
  ['Rau muống xào', 'rau-muong-xao'], ['Canh rau cải', 'canh-rau-cai'],
  ['Trứng xào cà chua', 'trung-xao-ca-chua'],
]);
const recipes = [
  ['Rau muống xào', 'dinner', 12, [['Rau muống', 1, 'bó']], [
    'Rửa rau muống và để ráo.', 'Cắt rau muống thành khúc.', 'Xào rau muống trên lửa lớn đến khi vừa chín.']],
  ['Canh rau cải', 'lunch', 15, [['Rau cải', 150, 'g']], [
    'Rửa sạch rau cải.', 'Cắt rau cải thành khúc vừa ăn.', 'Đun sôi nước rồi nấu rau cải đến khi chín.']],
  ['Trứng xào cà chua', 'lunch', 15, [['Trứng gà', 2, 'quả'], ['Cà chua', 120, 'g']], [
    'Cắt cà chua thành múi.', 'Đập trứng và khuấy đều.', 'Xào cà chua rồi thêm trứng, đảo đến khi trứng chín.']],
  ['Đậu phụ sốt cà chua', 'dinner', 20, [['Đậu phụ', 1, 'bìa'], ['Cà chua', 150, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Cắt đậu phụ thành miếng vuông.', 'Thái cà chua và hành lá.', 'Xào cà chua đến mềm rồi thêm đậu phụ và đun nhỏ lửa.']],
  ['Giá đỗ xào cà rốt', 'lunch', 12, [['Giá đỗ', 110, 'g'], ['Cà rốt', 70, 'g']], [
    'Rửa sạch giá đỗ.', 'Thái cà rốt thành sợi.', 'Xào cà rốt trước, thêm giá đỗ rồi đảo đến khi chín.']],
  ['Cháo cà rốt', 'breakfast', 35, [['Gạo', 55, 'g'], ['Cà rốt', 60, 'g']], [
    'Vo gạo và để ráo.', 'Thái hạt lựu cà rốt.', 'Nấu gạo với nước đến khi hạt mềm, thêm cà rốt và đun nhỏ lửa.']],
  ['Trứng hấp hành lá', 'breakfast', 18, [['Trứng gà', 2, 'quả'], ['Hành lá', 0.25, 'bó']], [
    'Thái nhỏ hành lá.', 'Đập trứng và khuấy đều với hành lá.', 'Hấp hỗn hợp đến khi phần giữa đông lại.']],
  ['Cá basa hấp hành', 'dinner', 24, [['Cá basa', 150, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Thấm khô cá basa.', 'Cắt hành lá thành khúc và xếp cùng cá.', 'Hấp cá đến khi thịt chín và tách thớ dễ dàng.']],
  ['Cá basa sốt dứa', 'lunch', 28, [['Cá basa', 150, 'g'], ['Dứa', 100, 'g'], ['Cà chua', 70, 'g']], [
    'Cắt dứa và cà chua thành miếng.', 'Áp chảo cá rồi gắp ra.', 'Nấu dứa và cà chua thành sốt rồi đun nhẹ cùng cá đến khi chín.']],
  ['Canh cà chua đậu phụ', 'dinner', 18, [['Đậu phụ', 1, 'bìa'], ['Cà chua', 150, 'g']], [
    'Cắt cà chua thành múi và đậu phụ thành khối.', 'Xào cà chua đến mềm.', 'Thêm nước, đun sôi rồi cho đậu phụ vào nấu.']],
  ['Bánh mì trứng áp chảo', 'breakfast', 12, [['Bánh mì', 1, 'cái'], ['Trứng gà', 2, 'quả']], [
    'Cắt bánh mì và nướng cho giòn mặt.', 'Đập trứng vào chảo và chiên đến khi chín.', 'Bày trứng vào bánh mì.']],
  ['Thịt ba chỉ kho dứa', 'dinner', 40, [['Thịt ba chỉ', 140, 'g'], ['Dứa', 80, 'g'], ['Nước mắm', 10, 'ml']], [
    'Cắt thịt ba chỉ và dứa thành miếng vừa ăn.', 'Áp chảo thịt cho săn rồi cho dứa và nước mắm.', 'Kho lửa nhỏ đến khi thịt chín mềm và nước kho sánh.']],
];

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
    const page = await must('GET', path, { query: { ...query, limit: '100', ...(cursor ? { cursor } : {}) } });
    items.push(...(page.items ?? page));
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}

async function attachImage(purpose, target, file) {
  const bytes = await readFile(new URL(`./demo-food-images/${file}.jpg`, import.meta.url));
  const key = stableKey('demo-food-image-v1:', purpose, target, bytes);
  const grant = await must('POST', '/media/upload-urls', {
    key, body: { purpose, targetId: target, contentType: 'image/jpeg', size: bytes.length },
  });
  let download = await call('GET', `/media/${grant.objectId}`);
  if (download.status !== 200) {
    const uploaded = await fetch(grant.uploadUrl, { method: 'PUT', headers: grant.headers, body: bytes });
    if (!uploaded.ok) throw new Error(`PUT ảnh ${file} HTTP ${uploaded.status}`);
    await must('POST', `/media/${grant.objectId}/complete`, { key: stableKey('complete:', grant.objectId) });
    download = await call('GET', `/media/${grant.objectId}`);
  }
  if (download.status !== 200) throw new Error(`Không mở được ảnh ${file}`);
  const downloaded = await fetch(download.json.data.downloadUrl);
  const data = new Uint8Array(await downloaded.arrayBuffer());
  if (!downloaded.ok || data[0] !== 0xff || data[1] !== 0xd8) throw new Error(`Ảnh ${file} chưa đọc được từ kho media`);
  return grant.objectId;
}

function recipeInput(recipe, name, imageObjectId) {
  const { servings, mealSlot, cookMinutes, steps, notes, ingredients } = recipe;
  return { name, servings, mealSlot, cookMinutes, steps, notes, ingredients, ...(imageObjectId ? { imageObjectId } : {}) };
}

await login(process.env.DEMO_ADMIN_EMAIL ?? 'admin@example.com', process.env.DEMO_ADMIN_PASSWORD);
const catalog = await must('GET', '/catalog');
const units = new Map(catalog.units.map(({ name, id }) => [name, id]));
const foods = new Map((await list('/admin/foods')).filter(food => food.scope === 'global' && food.status === 'active').map(food => [food.name, food]));
if (!foods.has('Rau cải')) {
  const tomato = foods.get('Cà chua');
  const created = await must('POST', '/admin/foods', {
    key: stableKey('demo-cooking:', 'Rau cải'),
    body: { name: 'Rau cải', categoryId: tomato.category_id, defaultUnitId: units.get('g'), defaultLocation: 'crisper' },
  });
  foods.set('Rau cải', created);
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
    recipe = await must('POST', templatePath, {
      key: stableKey('demo-template-v1:', name),
      body: { name, servings: 1, mealSlot, cookMinutes, steps, ingredients, status: 'published' },
    });
    console.log(`Công thức mẫu ${name}`);
  }
  if (recipe.status === 'published' && shouldAttach(recipe.imageObjectId) && photos.has(name)) {
    const image = await attachImage('recipe', recipe.id, photos.get(name));
    await must('PUT', `${templatePath}/${recipe.id}`, {
      ifMatch: recipe.version, body: { ...recipeInput(recipe, name, image), status: recipe.status },
    });
  }
}

await login();
for (const space of await list('/spaces')) {
  const pantry = await must('GET', `/spaces/${space.id}/lots/summary`);
  for (const food of pantry.groups) {
    if (!shouldAttach(food.imageObjectId) || !photos.has(food.name) || foods.get(food.name)?.id === food.foodId) continue;
    await attachImage('food', food.foodId, photos.get(food.name));
  }
  const path = `/spaces/${space.id}/recipes`;
  for (const recipe of await list(path, { source: 'space' })) {
    const name = recipe.name.replace(/ · Demo clip$/, '');
    if (!photos.has(name) || (!shouldAttach(recipe.imageObjectId) && name === recipe.name)) continue;
    const image = shouldAttach(recipe.imageObjectId) ? await attachImage('recipe', recipe.id, photos.get(name)) : recipe.imageObjectId;
    const updated = await must('PUT', `${path}/${recipe.id}`, {
      ifMatch: recipe.version, body: recipeInput(recipe, name, image),
    });
    if (updated.name !== name || updated.imageObjectId !== image) throw new Error(`Chưa cập nhật món ${name}`);
    console.log(`Ảnh món ${name} · ${updated.id}`);
  }
}
