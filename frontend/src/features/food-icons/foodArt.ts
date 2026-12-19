import { ArtCanvas, type ArtLayer, type ArtRun, type FoodArtDef } from './artCanvas';
import { DAIRY_ARTS } from './art/dairy';
import { FRUIT_ARTS } from './art/fruits';
import { MEAT_ARTS } from './art/meat';
import { MORE_FRUIT_ARTS } from './art/moreFruit';
import { MORE_PANTRY_ARTS } from './art/morePantry';
import { MORE_PROTEIN_ARTS } from './art/moreProtein';
import { MORE_VEG_ARTS } from './art/moreVeg';
import { SAUCE_ARTS } from './art/sauces';
import { SEAFOOD_ARTS } from './art/seafood';
import { STAPLE_ARTS } from './art/staples';
import { TOFU_ARTS } from './art/tofu';
import { VEGETABLE_ARTS } from './art/vegetables';
import { C } from './art/shared';

/** Thư viện ảnh pixel-art cho 205 loại nguyên liệu thường gặp. */
export const FOOD_ART_DEFS: FoodArtDef[] = [
  ...VEGETABLE_ARTS,
  ...FRUIT_ARTS,
  ...MEAT_ARTS,
  ...SEAFOOD_ARTS,
  ...TOFU_ARTS,
  ...STAPLE_ARTS,
  ...DAIRY_ARTS,
  ...SAUCE_ARTS,
  ...MORE_VEG_ARTS,
  ...MORE_FRUIT_ARTS,
  ...MORE_PROTEIN_ARTS,
  ...MORE_PANTRY_ARTS,
];

export interface FoodArt {
  def: FoodArtDef;
  runs: ArtRun[];
  layers: ArtLayer[];
}

/** Ảnh dự phòng cho tên nguyên liệu chưa có trong thư viện: giỏ rau quả. */
const FALLBACK_DEF: FoodArtDef = {
  id: 'misc',
  name: 'Nguyên liệu',
  category: 'veg',
  draw: (p: ArtCanvas) => {
    p.poly([[5, 17], [27, 17], [24, 27], [8, 27]], C.tan);
    p.rect(5, 16, 22, 2, C.tanDark);
    p.stroke(8, 20, 24, 20, C.brownDark, 0.4);
    p.stroke(10, 23, 22, 23, C.brownDark, 0.4);
    p.circle(11, 14, 3.2, C.red);
    p.leaf(11, 14, 7, 9, 3, C.green, C.greenLight);
    p.taper(17, 18, 22, 8, 2.4, 1, C.orange);
    p.leaf(22, 8, 26, 5, 3, C.green, C.greenLight);
    p.leaf(18, 15, 24, 11, 3, C.greenDark);
  },
};

/** Bỏ dấu tiếng Việt, chữ thường và gộp khoảng trắng để tra ảnh ổn định. */
export function normalizeFoodName(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function cleanName(input: string): string {
  return input.toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim();
}

const EXACT_INDEX = new Map<string, FoodArtDef>();
const FOLDED_INDEX = new Map<string, FoodArtDef>();
const PHRASES: { key: string; def: FoodArtDef }[] = [];

for (const def of FOOD_ART_DEFS) {
  for (const name of [def.name, ...(def.aliases ?? [])]) {
    const cleaned = cleanName(name);
    if (cleaned && !EXACT_INDEX.has(cleaned)) EXACT_INDEX.set(cleaned, def);
    const folded = normalizeFoodName(name);
    if (!folded) continue;
    if (!FOLDED_INDEX.has(folded)) FOLDED_INDEX.set(folded, def);
    PHRASES.push({ key: folded, def });
  }
}

PHRASES.sort((a, b) => b.key.length - a.key.length);
const UNIQUE_PHRASES = PHRASES.filter((item, index) => PHRASES.findIndex((other) => other.key === item.key) === index);

/** Tìm ảnh theo tên nguyên liệu (có dấu, không dấu, kèm mô tả như "cà chua bi"). */
export function findFoodArtDef(name: string | null | undefined): FoodArtDef | undefined {
  if (!name) return undefined;
  const cleaned = cleanName(name);
  if (!cleaned) return undefined;
  const exact = EXACT_INDEX.get(cleaned);
  if (exact) return exact;
  const folded = normalizeFoodName(cleaned);
  if (!folded) return undefined;
  const direct = FOLDED_INDEX.get(folded);
  if (direct) return direct;
  const padded = ` ${folded} `;
  for (const { key, def } of UNIQUE_PHRASES) {
    if (key.length < 3) continue;
    if (padded.includes(` ${key} `)) return def;
  }
  return undefined;
}

const CACHE = new Map<string, FoodArt>();

export function buildFoodArt(def: FoodArtDef): FoodArt {
  const canvas = new ArtCanvas();
  def.draw(canvas);
  const { runs, layers } = canvas.finish();
  return { def, runs, layers };
}

/** Ảnh đã dựng sẵn (cache theo id) cho tên nguyên liệu; luôn trả về ảnh dự phòng. */
export function foodArtFor(name: string | null | undefined): FoodArt {
  const def = findFoodArtDef(name) ?? FALLBACK_DEF;
  const cached = CACHE.get(def.id);
  if (cached) return cached;
  const art = buildFoodArt(def);
  CACHE.set(def.id, art);
  return art;
}
