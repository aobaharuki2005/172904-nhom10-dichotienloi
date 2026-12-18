const path = require('node:path');

const compiled = process.argv[2];
const { COOKING_ACTIONS, COOKING_ACTION_ALIASES, buildCookingScript } = require(path.join(compiled, 'actions.js'));
const { ingredientKind, ingredientPalette, normalizeVi } = require(path.join(compiled, 'ingredients.js'));
const { buildLeafyCutLayers } = require(path.join(compiled, 'cutScene.js'));
const { buildCookingScene, buildIngredientSprite } = require(path.join(compiled, 'scene.js'));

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
  return { id, name, aliases, kind, palette: ingredientPalette(name), sprite: buildIngredientSprite(kind, ingredientPalette(name)) };
});

const defaultSubjects = {
  prep: 'ca-rot', wash: 'rau-muong', peel: 'ca-rot', chop: 'rau-cai', slice: 'rau-cai',
  mince: 'thit-heo', marinate: 'thit-heo', season: 'muoi', measure: 'nuoc', stir: 'rau-muong',
  boil: 'rau-cai', simmer: 'thit-heo', steam: 'ca-loc', fry: 'dau-phu', heat: null,
  drain: 'rau-muong', plate: 'ca-chua',
};

const specificSubjects = {
  chunks: 'rau-cai', 'crack-egg': 'trung-ga', sprinkle: 'muoi',
};

const aliasesById = new Map(COOKING_ACTION_ALIASES.map(({ id, aliases }) => [id, aliases]));
const actions = Object.values(COOKING_ACTIONS).map(action => {
  const sample = specificSubjects[action.id] ?? defaultSubjects[action.motion ?? action.id];
  let ids = [sample];
  if (['chop', 'slice', 'chunks'].includes(action.id)) ids = ['rau-cai', 'rau-muong'];
  if (action.id === 'sprinkle') ids = ['muoi', 'tieu'];
  return {
    ...action,
    aliases: aliasesById.get(action.id),
    clips: ids.map(ingredientId => {
      const ingredient = ingredients.find(item => item.id === ingredientId);
      const frames = Array.from({ length: action.frameCount }, (_, frame) =>
        buildCookingScene(action.id, frame, ingredient?.palette, ingredient?.kind));
      return { ingredientId, frames };
    }),
  };
});

if (actions.length !== 100 || new Set(actions.map(action => action.id)).size !== 100) {
  throw new Error('Expected 100 unique cooking action IDs');
}

const leafyCut = ingredients.slice(0, 2).map(({ id, kind }) => ({
  id,
  frames: Array.from({ length: COOKING_ACTIONS.chop.frameCount }, (_, frame) =>
    buildLeafyCutLayers(frame, kind, false)),
}));
const [mustard, spinach] = leafyCut;
for (const [index, frame] of mustard.frames.entries()) {
  const other = spinach.frames[index];
  for (const layer of ['holdingHand', 'cuttingHand', 'knife']) {
    if (JSON.stringify(frame.layers[layer]) !== JSON.stringify(other.layers[layer])) {
      throw new Error(`Shared cut layer diverged at frame ${index}: ${layer}`);
    }
  }
  if (JSON.stringify(frame.layers.ingredient) === JSON.stringify(other.layers.ingredient)) {
    throw new Error(`Expected different leafy vegetable sprites at frame ${index}`);
  }
}

const recipeExamples = [
  { steps: ['Cắt rau cải.'], ingredients: [{ name: 'Rau cải' }] },
  { steps: ['Cắt rau muống.'], ingredients: [{ name: 'Rau muống' }] },
  { steps: ['Rắc 1 thìa muối.'], ingredients: [{ name: 'Muối', amount: '1 thìa' }] },
  { steps: ['Bật bếp ở mức lửa nhỏ.'], ingredients: [] },
].map(example => ({
  input: example,
  steps: buildCookingScript({ name: 'Món mẫu', ...example }).map(step => ({
    instruction: step.original,
    actionId: step.action,
    ingredientId: ingredients.find(item => [item.name, ...item.aliases].some(
      name => normalizeVi(name) === normalizeVi(step.ingredients[0]?.name ?? ''),
    ))?.id ?? null,
  })),
}));
const expectedExamples = [
  ['chop', 'rau-cai'], ['chop', 'rau-muong'], ['sprinkle', 'muoi'], ['low-heat', null],
];
for (const [index, [actionId, ingredientId]] of expectedExamples.entries()) {
  const step = recipeExamples[index].steps[0];
  if (step?.actionId !== actionId || step.ingredientId !== ingredientId) {
    throw new Error(`Recipe example ${index} did not resolve to ${actionId} / ${ingredientId}`);
  }
}
process.stdout.write(JSON.stringify({ actions, ingredients, leafyCut, recipeExamples }));
