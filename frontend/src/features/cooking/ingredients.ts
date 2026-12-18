/**
 * Bộ nhận diện nguyên liệu cho người mẫu pixel: mỗi loại nguyên liệu có một
 * bảng màu và một kiểu hình khối để khi thay nguyên liệu trong cùng một hành
 * động, người mẫu vẫn cầm/đặt đúng thứ đang nấu.
 */

export interface PaletteColor {
  main: string;
  dark: string;
  light: string;
}

export type IngredientKind = 'tomato' | 'egg' | 'fish' | 'meat' | 'greens' | 'mustard-greens' | 'water-spinach' | 'carrot' | 'tofu' | 'bread' | 'spice' | 'liquid' | 'neutral';

export const INGREDIENT_PALETTE: Record<IngredientKind, PaletteColor> = {
  tomato: { main: '#E5484D', dark: '#B42318', light: '#FFB3B5' },
  egg: { main: '#F7C948', dark: '#D99A1E', light: '#FFF3C4' },
  fish: { main: '#7FB3C8', dark: '#3D6E85', light: '#E3F2F7' },
  meat: { main: '#E59A8B', dark: '#B86557', light: '#F9D7CF' },
  'mustard-greens': { main: '#699144', dark: '#274D38', light: '#D8E69C' },
  'water-spinach': { main: '#358052', dark: '#173D31', light: '#A2CD66' },
  greens: { main: '#5DB075', dark: '#2F6B40', light: '#CBEBD3' },
  carrot: { main: '#F08C2E', dark: '#B85F12', light: '#FFD4A8' },
  tofu: { main: '#F4E7C5', dark: '#CDB88A', light: '#FFF9EA' },
  bread: { main: '#E0B36A', dark: '#B5803B', light: '#F7DFB5' },
  spice: { main: '#8C5A2B', dark: '#5A3517', light: '#D9B38C' },
  liquid: { main: '#8EC5E8', dark: '#4F8DB5', light: '#D7EEFA' },
  neutral: { main: '#D7C4A3', dark: '#9C8765', light: '#F1E7D6' },
};

/** Bỏ dấu tiếng Việt, chữ thường và gộp khoảng trắng để so khớp ổn định. */
export function normalizeVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function has(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

function hasAny(text: string, phrases: string[]): boolean {
  return phrases.some((phrase) => has(text, phrase));
}

/** Phân loại nguyên liệu từ tên tiếng Việt (đã bỏ dấu) hoặc tiếng Anh. */
export function ingredientKind(name: string): IngredientKind {
  const n = normalizeVi(name);
  if (!n) return 'neutral';
  const words = n.split(' ');

  if (hasAny(n, ['rau muong', 'water spinach', 'morning glory'])) return 'water-spinach';
  if (hasAny(n, ['rau cai', 'cai xanh', 'cai ngot', 'mustard greens'])) return 'mustard-greens';
  if (hasAny(n, ['trung', 'egg', 'hot ga', 'long do'])) return 'egg';
  if (hasAny(n, ['ca chua', 'tomato', 'ca bi'])) return 'tomato';
  if (hasAny(n, ['ca rot', 'carrot', 'bi do', 'bi ngot'])) return 'carrot';
  if (hasAny(n, ['dau hu', 'dau phu', 'tofu', 'dau nanh', 'dau trang', 'dau non'])) return 'tofu';
  if (hasAny(n, ['dau an', 'dau me', 'dau dieu', 'dau thuc vat'])) return 'spice';
  if (hasAny(n, ['muoi', 'mam', 'nuoc mam', 'duong', 'tieu', 'bot ngot', 'hat nem', 'bot canh', 'toi', 'gung', 'hanh tim', 'ot', 'sa', 'que', 'hoi', 'dinh huong', 'me', 'tac', 'chanh', 'giam', 'ruou', 'dau hao', 'xi dau', 'tuong', 'mayonnaise', 'salt', 'sugar', 'pepper', 'sauce', 'spice', 'seasoning'])) return 'spice';
  if (hasAny(n, ['nuoc', 'sua', 'sua tuoi', 'sua chua', 'cream', 'milk', 'water', 'nuoc cot', 'nuoc dua', 'broth', 'stock'])) return 'liquid';
  if (hasAny(n, ['ca loc', 'ca basa', 'ca ro', 'ca dieu hong', 'ca thu', 'ca ngu', 'ca com', 'ca hoi', 'ca tre', 'ca chinh', 'ca chim', 'ca song', 'muc', 'hai san', 'tep', 'tom', 'cua', 'ngheu', 'so', 'oc', 'fish', 'salmon', 'shrimp'])) return 'fish';
  if (has(n, 'ca')) return 'fish';
  if (hasAny(n, ['thit', 'thit ga', 'thit heo', 'thit bo', 'thit vit', 'suon', 'giam bong', 'xuc xich', 'bacon', 'ham', 'long heo', 'ga', 'vit', 'heo', 'bo', 'meat', 'pork', 'beef', 'chicken'])) return 'meat';
  if (hasAny(n, ['rau', 'cai', 'cai xanh', 'cai ngot', 'ca tim', 'bi xanh', 'bi', 'muop', 'bau', 'su su', 'su hao', 'hanh la', 'ngo ri', 'ngo', 'thi la', 'hung que', 'bac ha', 'kinh gioi', 'rau ram', 'diep ca', 'xa lach', 'gia do', 'gia', 'dua leo', 'dua', 'nam', 'moc nhi', 'dau que', 'dau do', 'dau xanh', 'dau ga', 'dau bap', 'greens', 'vegetable', 'herb', 'lettuce', 'cabbage', 'mushroom', 'cucumber', 'spinach'])) return 'greens';
  if (hasAny(n, ['dau', 'bean', 'lentil', 'chickpea'])) return 'tofu';
  if (hasAny(n, ['banh mi', 'banh', 'mi', 'mi y', 'bun', 'pho', 'mien', 'khoai', 'khoai tay', 'khoai lang', 'com', 'gao', 'ngu coc', 'yen mach', 'bot mi', 'bread', 'rice', 'pasta', 'noodle', 'potato', 'oat'])) return 'bread';
  if (words.length > 0 && !Number.isNaN(Number(words[0]))) return 'spice';
  return 'neutral';
}

export function ingredientPalette(name: string): PaletteColor {
  const normalized = normalizeVi(name);
  if (has(normalized, 'muoi')) return { main: '#DCE6DF', dark: '#8CA49E', light: '#FFFDF0' };
  if (hasAny(normalized, ['tieu', 'pepper'])) return { main: '#4A3630', dark: '#281F21', light: '#946451' };
  return INGREDIENT_PALETTE[ingredientKind(name)];
}

/** Các từ khóa thường gặp của gia vị để gợi ý nguyên liệu khi bước chỉ nói "nêm gia vị". */
export const SEASONING_WORDS = ['muoi', 'mam', 'duong', 'tieu', 'bot ngot', 'hat nem', 'dau an', 'toi', 'gung', 'ot', 'hanh', 'dau dieu', 'sa', 'que', 'hoi'];
