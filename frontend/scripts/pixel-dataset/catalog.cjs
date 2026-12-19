const path = require('node:path');
const { pathToFileURL } = require('node:url');

const compiled = process.argv[2];
const { COOKING_ACTION_LIST, buildCookingScript } = require(path.join(compiled, 'cooking/actions.js'));
const { ingredientKind, ingredientPalette, normalizeVi } = require(path.join(compiled, 'cooking/ingredients.js'));
const { buildLeafyCutLayers, LEAF_CUT_FRAME_COUNT } = require(path.join(compiled, 'cooking/cutScene.js'));
const { buildCookingScene, buildIngredientSprite, detailedLeafyCut } = require(path.join(compiled, 'cooking/scene.js'));
const { ART_SIZE } = require(path.join(compiled, 'food-icons/artCanvas.js'));
const { FOOD_ART_DEFS, buildFoodArt } = require(path.join(compiled, 'food-icons/foodArt.js'));

const ingredients = [
  ['rau-cai', 'Rau cải', ['Cải xanh', 'Cải ngọt']],
  ['rau-muong', 'Rau muống', []],
  ['ca-rot', 'Cà rốt', []],
  ['ca-chua', 'Cà chua', ['Cà bi']],
  ['trung-ga', 'Trứng gà', ['Hột gà']],
  ['ca-loc', 'Cá lóc', []],
  ['thit-heo', 'Thịt heo', ['Thịt lợn']],
  ['dau-phu', 'Đậu phụ', ['Đậu hũ']],
  ['banh-mi', 'Bánh mì', []],
  ['muoi', 'Muối', []],
  ['tieu', 'Tiêu', ['Hạt tiêu']],
  ['nuoc', 'Nước', []],
].map(([id, name, aliases]) => {
  const kind = ingredientKind(name);
  const palette = ingredientPalette(name);
  return { id, name, aliases, kind, palette, sprite: buildIngredientSprite(kind, palette) };
});

const stationSubjects = {
  counter: 'ca-rot', sink: 'rau-muong', board: 'ca-rot', bowl: 'trung-ga',
  pot: 'rau-cai', pan: 'dau-phu', plate: 'ca-chua',
};
const recipeExamples = [
  { steps: ['Cắt rau cải.'], ingredients: [{ name: 'Rau cải' }] },
  { steps: ['Cắt rau muống.'], ingredients: [{ name: 'Rau muống' }] },
  { steps: ['Rắc muối.'], ingredients: [{ name: 'Muối', amount: '1 thìa' }] },
  { steps: ['Bật bếp.'], ingredients: [] },
].map(input => ({
  input,
  steps: buildCookingScript({ name: 'Món mẫu', ...input }).map(step => ({
    instruction: step.original,
    actionId: step.action,
    ingredientId: ingredients.find(item => [item.name, ...item.aliases].some(
      name => normalizeVi(name) === normalizeVi(step.ingredients[0]?.name ?? ''),
    ))?.id ?? null,
  })),
}));

const actions = COOKING_ACTION_LIST.map(action => {
  let ids = [stationSubjects[action.station] ?? 'ca-rot'];
  if (['chop', 'slice', 'cut_chunks'].includes(action.id)) ids = ['rau-cai', 'rau-muong'];
  if (action.id === 'sprinkle') ids = ['muoi', 'tieu'];
  if (['heat', 'turn_off'].includes(action.id)) ids = [null];
  return {
    ...action,
    clips: ids.map(ingredientId => {
      const ingredient = ingredients.find(item => item.id === ingredientId);
      const leaf = detailedLeafyCut(action.id, ingredient?.name ?? '');
      const count = leaf ? LEAF_CUT_FRAME_COUNT : action.frameCount;
      const frames = Array.from({ length: count }, (_, frame) =>
        buildCookingScene(action.id, frame, ingredient?.palette, ingredient?.kind, leaf));
      return { ingredientId, durationSeconds: leaf ? 2.7 : action.loopSec, frames };
    }),
  };
});

if (actions.length !== 126 || new Set(actions.map(action => action.id)).size !== 126) {
  throw new Error('Expected 126 unique cooking action IDs');
}
const leafyCut = ingredients.slice(0, 2).map(({ id, name }) => ({
  id,
  frames: Array.from({ length: LEAF_CUT_FRAME_COUNT }, (_, frame) =>
    buildLeafyCutLayers(frame, detailedLeafyCut('chop', name), false)),
}));
const [mustard, spinach] = leafyCut;
for (const [index, frame] of mustard.frames.entries()) {
  const other = spinach.frames[index];
  for (const layer of ['holdingHand', 'cuttingHand', 'knife']) {
    if (JSON.stringify(frame.layers[layer]) !== JSON.stringify(other.layers[layer])) {
      throw new Error(`Shared cut layer diverged at frame ${index}: ${layer}`);
    }
  }
}
const icons = FOOD_ART_DEFS.map(({ draw, ...definition }, index) => ({
  ...definition, width: ART_SIZE, height: ART_SIZE, runs: buildFoodArt(FOOD_ART_DEFS[index]).runs,
}));
if (new Set(icons.map(icon => icon.id)).size !== icons.length) {
  throw new Error('Duplicate ingredient icon ID');
}

async function main() {
  const { recipes, photos, locationFor } = await import(pathToFileURL(path.join(__dirname, '../cooking-seed-data.mjs')));
  const content = {
    recipes: recipes.map(([name, mealSlot, cookMinutes, lines, steps]) => ({
      name, mealSlot, cookMinutes, servings: 1, steps,
      ingredients: lines.map(([name, quantity, unit]) => ({ name, quantity, unit, location: locationFor(name) })),
    })),
    photos: Array.from(photos, ([name, file]) => ({ name, path: `photos/${file}.jpg` })),
  };
  process.stdout.write(JSON.stringify({ actions, ingredients, leafyCut, recipeExamples, icons, content }));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
