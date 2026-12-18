import { ACTION_VARIANTS } from './variants';
import { ingredientPalette, normalizeVi, SEASONING_WORDS, type PaletteColor } from './ingredients';

/**
 * Bộ hành động nấu ăn tái sử dụng cho người mẫu pixel.
 * Mọi hành động đều nhận nguyên liệu động (tên, lượng, màu) nên chỉ cần thay
 * nguyên liệu đầu vào là có ngay hoạt cảnh + hướng dẫn tương ứng.
 */
export type BaseCookingAction =
  | 'prep'
  | 'wash'
  | 'peel'
  | 'chop'
  | 'slice'
  | 'mince'
  | 'marinate'
  | 'season'
  | 'measure'
  | 'stir'
  | 'boil'
  | 'simmer'
  | 'steam'
  | 'fry'
  | 'heat'
  | 'drain'
  | 'plate';

export type CookingActionId = BaseCookingAction | typeof ACTION_VARIANTS[number][0];
export type CookingEffect = typeof ACTION_VARIANTS[number][6];
export type KitchenStation = 'counter' | 'sink' | 'board' | 'bowl' | 'pot' | 'pan' | 'plate';

export interface ActionPhase {
  /** 0..1 vị trí bắt đầu pha trong vòng lặp. */
  at: number;
  label: string;
}

export interface CookingActionDef {
  id: CookingActionId;
  motion?: BaseCookingAction;
  effect?: CookingEffect;
  /** Nhãn ngắn hiển thị trên thẻ hành động. */
  label: string;
  /** Động từ dùng trong accessibilityLabel. */
  verb: string;
  station: KitchenStation;
  tool: string;
  /** Số khung hình pixel trong một vòng lặp. */
  frameCount: number;
  /** Thời gian một vòng lặp gợi ý (giây). */
  loopSec: number;
  phases: ActionPhase[];
  /** Câu hướng dẫn mẫu; {dish} là tên nguyên liệu chính, {amount} là lượng, {all} là các nguyên liệu. */
  instruction: string;
  /** Mẹo an toàn/ngon hơn. */
  tip: string;
}

const BASE_ACTIONS: Record<BaseCookingAction, CookingActionDef> = {
  prep: {
    id: 'prep', label: 'Chuẩn bị', verb: 'chuẩn bị nguyên liệu', station: 'counter', tool: 'thớt, dao, bát',
    frameCount: 6, loopSec: 2.4,
    phases: [{ at: 0, label: 'Rửa tay và bày dụng cụ' }, { at: 0.45, label: 'Đong đủ lượng cần dùng' }],
    instruction: 'Chuẩn bị {all} trên mặt bàn sạch cùng thớt, dao và bát. Đong đủ {amount} theo công thức.',
    tip: 'Cân/đong trước khi nấu giúp kiểm soát khẩu phần và gia vị chính xác hơn.',
  },
  wash: {
    id: 'wash', label: 'Rửa sạch', verb: 'rửa nguyên liệu', station: 'sink', tool: 'bồn rửa, vòi nước',
    frameCount: 8, loopSec: 2.2,
    phases: [{ at: 0, label: 'Mở vòi nước chảy' }, { at: 0.25, label: 'Xoa nhẹ bề mặt' }, { at: 0.75, label: 'Để ráo nước' }],
    instruction: 'Rửa {dish} ({amount}) dưới vòi nước chảy, dùng tay xoa nhẹ từng phần rồi để ráo trước khi chế biến.',
    tip: 'Rửa rau dưới vòi nước chảy thay vì ngâm lâu; thực phẩm sống và chín nên rửa riêng.',
  },
  peel: {
    id: 'peel', label: 'Gọt vỏ', verb: 'gọt vỏ nguyên liệu', station: 'board', tool: 'dao gọt',
    frameCount: 8, loopSec: 2.4,
    phases: [{ at: 0, label: 'Đặt nguyên liệu cố định' }, { at: 0.25, label: 'Gọt mỏng từ trên xuống' }, { at: 0.8, label: 'Bỏ vỏ, rửa lại' }],
    instruction: 'Gọt/bóc vỏ {dish} ({amount}) thành lớp mỏng, giữ lại phần thịt quả. Đặt nguyên liệu lên thớt để cố định trước khi gọt.',
    tip: 'Gọt hướng lưỡi dao ra xa tay; nguyên liệu tròn nên cắt đôi tạo mặt phẳng trước.',
  },
  chop: {
    id: 'chop', label: 'Thái nhỏ', verb: 'thái nhỏ nguyên liệu', station: 'board', tool: 'dao, thớt',
    frameCount: 8, loopSec: 2.0,
    phases: [{ at: 0, label: 'Giữ chắc nguyên liệu' }, { at: 0.2, label: 'Thái đều tay' }, { at: 0.75, label: 'Gom phần đã thái' }],
    instruction: 'Thái {dish} ({amount}) thành miếng nhỏ đều tay trên thớt. Một tay giữ cuộn tròn đầu ngón tay, tay kia cầm dao thái đều.',
    tip: 'Không đặt đầu ngón tay thẳng dưới lưỡi dao; thái miếng đều nhau để nguyên liệu chín cùng lúc.',
  },
  slice: {
    id: 'slice', label: 'Thái lát', verb: 'thái lát nguyên liệu', station: 'board', tool: 'dao, thớt',
    frameCount: 8, loopSec: 2.2,
    phases: [{ at: 0, label: 'Giữ chắc nguyên liệu' }, { at: 0.2, label: 'Thái lát mỏng đều' }, { at: 0.8, label: 'Xếp lát lên đĩa' }],
    instruction: 'Thái {dish} ({amount}) thành lát theo độ dày ghi trong công thức, đều nhau để khi nấu chín đều và đẹp mắt.',
    tip: 'Với rau củ tròn, cắt một lát mỏng làm chân đế để thái an toàn hơn.',
  },
  mince: {
    id: 'mince', label: 'Băm nhuyễn', verb: 'băm nhuyễn nguyên liệu', station: 'board', tool: 'dao, thớt',
    frameCount: 8, loopSec: 1.8,
    phases: [{ at: 0, label: 'Cắt khúc nhỏ' }, { at: 0.3, label: 'Băm nhuyễn đều' }, { at: 0.8, label: 'Gom vào bát' }],
    instruction: 'Cắt {dish} ({amount}) thành khúc nhỏ rồi băm nhuyễn đều tay trên thớt.',
    tip: 'Băm nguyên liệu thơm như tỏi, hành, gừng trước rồi mới băm thực phẩm khác để không lẫn mùi.',
  },
  marinate: {
    id: 'marinate', label: 'Ướp gia vị', verb: 'ướp nguyên liệu', station: 'bowl', tool: 'bát, đũa',
    frameCount: 8, loopSec: 2.4,
    phases: [{ at: 0, label: 'Cho nguyên liệu vào bát' }, { at: 0.3, label: 'Rưới gia vị, trộn đều' }, { at: 0.75, label: 'Để thấm theo công thức' }],
    instruction: 'Cho {dish} ({amount}) vào bát cùng gia vị đã đong, trộn đều bằng đũa và để thấm theo thời gian trong công thức.',
    tip: 'Ướp trong tủ lạnh nếu dùng thịt, cá hoặc hải sản sống.',
  },
  season: {
    id: 'season', label: 'Nêm nếm', verb: 'nêm nếm gia vị', station: 'bowl', tool: 'thìa, bát',
    frameCount: 6, loopSec: 2.2,
    phases: [{ at: 0, label: 'Đong gia vị từng ít' }, { at: 0.35, label: 'Rắc đều, khuấy nhẹ' }, { at: 0.75, label: 'Nếm và chỉnh vị' }],
    instruction: 'Nêm {dish} ({amount}) từng chút một, khuấy đều. Nếu món đã chín và có thể nếm, kiểm tra vị trước khi thêm.',
    tip: 'Nêm nhạt hơn khẩu vị một chút trước khi cạn nước; có thể ăn kèm rau để cân bằng vị mặn.',
  },
  measure: {
    id: 'measure', label: 'Đong / rót nước', verb: 'đong và rót nguyên liệu lỏng', station: 'pot', tool: 'cốc đong, thìa',
    frameCount: 8, loopSec: 2.4,
    phases: [{ at: 0, label: 'Đong đủ lượng vào cốc' }, { at: 0.3, label: 'Rót từ từ vào nồi' }, { at: 0.8, label: 'Đặt cốc xuống, khuấy đều' }],
    instruction: 'Đong {amount} cho {dish} vào cốc, rót từ từ vào nồi cùng {all}. Giữ lượng nước theo bước gốc.',
    tip: 'Rót từ từ theo thành nồi để tránh bắn nước nóng; nếu dùng nước dùng, hớt bọt sau khi sôi.',
  },
  stir: {
    id: 'stir', label: 'Xào / đảo đều', verb: 'xào đảo nguyên liệu', station: 'pan', tool: 'chảo, xẻng đảo',
    frameCount: 8, loopSec: 2.0,
    phases: [{ at: 0, label: 'Làm nóng chảo, cho chút dầu' }, { at: 0.25, label: 'Đảo theo mức lửa của công thức' }, { at: 0.78, label: 'Kiểm tra theo bước gốc' }],
    instruction: 'Làm nóng chảo với một chút dầu, cho {dish} ({amount}) vào đảo đều tay với mức lửa và thời gian ghi trong công thức.',
    tip: 'Lửa lớn và đảo nhanh giúp rau xào giữ màu xanh, không ra nhiều nước; không đổ dồn nguyên liệu ướt vào dầu nóng.',
  },
  boil: {
    id: 'boil', label: 'Nấu / luộc', verb: 'nấu nguyên liệu trong nồi', station: 'pot', tool: 'nồi, đũa khuấy',
    frameCount: 8, loopSec: 2.8,
    phases: [{ at: 0, label: 'Cho nước và nguyên liệu vào nồi' }, { at: 0.25, label: 'Đun sôi' }, { at: 0.55, label: 'Chỉnh mức lửa theo công thức' }, { at: 0.82, label: 'Khuấy nhẹ, kiểm tra độ chín' }],
    instruction: 'Cho {dish} ({amount}) vào nồi với lượng nước ghi trong công thức. Thực hiện theo thời gian và mức nhiệt của bước gốc.',
    tip: 'Không đậy kín khi nấu canh rau xanh để giữ màu; khuấy nhẹ để nguyên liệu không dính đáy nồi.',
  },
  simmer: {
    id: 'simmer', label: 'Kho / hầm', verb: 'kho hầm nguyên liệu', station: 'pot', tool: 'nồi, nắp đậy',
    frameCount: 8, loopSec: 3.0,
    phases: [{ at: 0, label: 'Cho nguyên liệu và nước vào nồi' }, { at: 0.25, label: 'Đun sôi rồi hạ lửa nhỏ' }, { at: 0.55, label: 'Đậy nắp, kho nhỏ lửa' }, { at: 0.82, label: 'Mở nắp, đảo và rút nước' }],
    instruction: 'Kho/hầm {dish} ({amount}) trên lửa nhỏ, đậy nắp, thỉnh thoảng mở nắp đảo nhẹ để nguyên liệu thấm đều và nước không bị cháy cạn.',
    tip: 'Kiểm tra lượng nước khi kho lâu; thêm nước ấm nếu cần thay vì nước lạnh để món không bị cứng.',
  },
  steam: {
    id: 'steam', label: 'Hấp', verb: 'hấp nguyên liệu', station: 'pot', tool: 'xửng hấp, nồi',
    frameCount: 8, loopSec: 2.8,
    phases: [{ at: 0, label: 'Đun sôi nước dưới xửng' }, { at: 0.2, label: 'Cho nguyên liệu vào xửng' }, { at: 0.55, label: 'Đậy nắp, hấp chín' }, { at: 0.82, label: 'Kiểm tra độ chín' }],
    instruction: 'Đun sôi nước dưới xửng, xếp {dish} ({amount}) lên vỉ rồi đậy nắp hấp theo thời gian và mức nhiệt ghi trong công thức.',
    tip: 'Mở nắp theo hướng xa người để tránh hơi nóng.',
  },
  fry: {
    id: 'fry', label: 'Chiên / áp chảo', verb: 'chiên nguyên liệu', station: 'pan', tool: 'chảo, xẻng',
    frameCount: 8, loopSec: 2.4,
    phases: [{ at: 0, label: 'Làm nóng dầu vừa đủ' }, { at: 0.25, label: 'Cho nguyên liệu vào chảo' }, { at: 0.55, label: 'Lật đều hai mặt' }, { at: 0.82, label: 'Vớt ra giấy thấm dầu' }],
    instruction: 'Làm nóng chảo với lượng dầu vừa đủ, cho {dish} ({amount}) vào chiên/áp chảo và lật đều đến khi chín vàng hai mặt.',
    tip: 'Dùng chảo chống dính và lửa vừa để hạn chế dầu bắn; thấm bớt dầu sau khi chiên.',
  },
  heat: {
    id: 'heat', label: 'Bật bếp', verb: 'bật bếp và làm nóng dụng cụ', station: 'pot', tool: 'bếp, nồi/chảo',
    frameCount: 6, loopSec: 2.4,
    phases: [{ at: 0, label: 'Vặn núm bật bếp' }, { at: 0.3, label: 'Đặt dụng cụ lên vùng nấu' }, { at: 0.65, label: 'Kiểm tra mức lửa' }],
    instruction: 'Bật bếp, đặt dụng cụ nấu lên vùng nấu và chỉnh mức lửa ghi trong công thức. Cho nguyên liệu vào theo đúng thứ tự công thức.',
    tip: 'Không để tay gần lửa; lau khô đáy nồi/chảo trước khi đặt lên bếp để tránh dầu nước bắn.',
  },
  drain: {
    id: 'drain', label: 'Để ráo / vắt', verb: 'để ráo nguyên liệu', station: 'sink', tool: 'rổ, khăn sạch',
    frameCount: 8, loopSec: 2.4,
    phases: [{ at: 0, label: 'Đổ nguyên liệu ra rổ' }, { at: 0.35, label: 'Xả lại nước sạch' }, { at: 0.75, label: 'Lắc nhẹ cho ráo' }],
    instruction: 'Đổ {dish} ({amount}) ra rổ, xả lại nước sạch nếu cần rồi lắc nhẹ cho ráo nước trước khi dùng.',
    tip: 'Vắt nhẹ hoặc để ráo kỹ để món xào không bị ra nước; không dùng chung rổ với thực phẩm sống chưa rửa.',
  },
  plate: {
    id: 'plate', label: 'Trình bày', verb: 'bày món ra đĩa', station: 'plate', tool: 'đĩa/tô, thìa múc',
    frameCount: 6, loopSec: 2.4,
    phases: [{ at: 0, label: 'Chọn đĩa/tô sạch' }, { at: 0.3, label: 'Múc món ra từ từ' }, { at: 0.7, label: 'Trang trí rau thơm' }],
    instruction: 'Múc/bày {dish} ({amount}) ra đĩa hoặc tô sạch, rưới nước sốt/nước dùng nếu có, và thêm phần trang trí theo công thức.',
    tip: 'Lau sạch miệng đĩa trước khi mang ra bàn.',
  },
};

export const COOKING_ACTIONS = {
  ...BASE_ACTIONS,
  ...Object.fromEntries(ACTION_VARIANTS.map(([id, motion, label, , tool, instruction, effect]) => {
    const base = BASE_ACTIONS[motion];
    return [id, {
      ...base, id, motion, effect, label, verb: label.toLowerCase(), tool, instruction,
      phases: [{ at: 0, label: 'Chuẩn bị dụng cụ' }, { at: 0.25, label }, { at: 0.8, label: 'Hoàn tất thao tác' }],
      tip: 'Đối chiếu lượng, thời gian và mức nhiệt với bước gốc của công thức.',
    } satisfies CookingActionDef];
  })),
} as Record<CookingActionId, CookingActionDef>;

const BASE_TERMS = {
  prep: 'chuẩn bị|sơ chế',
  wash: 'rửa sạch|rửa',
  peel: 'gọt vỏ|bóc vỏ|lột vỏ|gọt',
  chop: 'thái nhỏ|cắt nhỏ|thái|cắt|xắt',
  slice: 'thái lát|cắt lát|thái mỏng|cắt mỏng',
  mince: 'băm nhuyễn|băm nhỏ|băm',
  marinate: 'ướp gia vị|tẩm gia vị|ướp',
  season: 'nêm nếm|nêm gia vị|thêm gia vị|nêm',
  measure: 'đong|đo lượng',
  stir: 'xào|đảo đều|đảo nhanh|khuấy',
  boil: 'đun sôi|nấu chín|luộc|nấu|đun',
  simmer: 'kho nhỏ lửa|hầm|rim|kho',
  steam: 'hấp',
  fry: 'chiên|rán',
  heat: 'bật bếp|bật lửa|bật công tắc',
  drain: 'để ráo|để ráo nước|vớt ra|chắt nước',
  plate: 'bày ra đĩa|bày ra|múc ra|trình bày|cho ra đĩa',
} satisfies Record<BaseCookingAction, string>;

export const COOKING_ACTION_ALIASES = [
  ...ACTION_VARIANTS.map(([id, , , terms]) => [id, terms] as const),
  ...Object.entries(BASE_TERMS) as [BaseCookingAction, string][],
].map(([id, terms]) => ({ id, aliases: terms.split('|') }));

const ACTION_TERMS = COOKING_ACTION_ALIASES.flatMap(({ id, aliases }) =>
  aliases.map((term) => ({ id, term: normalizeVi(term) })),
);


export interface IngredientCue {
  name: string;
  amount: string;
  foodId?: string;
  palette: PaletteColor;
}

export interface CookingStep {
  index: number;
  sourceIndex: number;
  original: string;
  action: CookingActionId | null;
  ingredients: IngredientCue[];
}

export interface CoachIngredientInput {
  foodId?: string;
  name: string;
  amount?: string;
}

export interface CookingScriptInput {
  name: string;
  steps?: string[] | null;
  ingredients: CoachIngredientInput[];
}

function uniqueIngredients(list: CoachIngredientInput[], limit = 3): CoachIngredientInput[] {
  const seen = new Set<string>();
  const out: CoachIngredientInput[] = [];
  for (const item of list) {
    const key = normalizeVi(item.name);
    if (!item.name.trim() || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

/** Chỉ minh họa cụm chỉ dẫn đầu câu, tránh nhận nhầm danh từ hoặc thao tác bị phủ định. */
export function detectCookingAction(step: string): CookingActionId | null {
  const text = normalizeVi(step).replace(/^(?:(?:buoc )?\d+ |roi |sau do |tiep theo |tiep den )+/, '');
  let match: { id: CookingActionId; term: string } | undefined;
  for (const candidate of ACTION_TERMS) {
    if ((text === candidate.term || text.startsWith(candidate.term + ' ')) &&
        (!match || candidate.term.length > match.term.length)) {
      match = candidate;
    }
  }
  if (match?.id === 'heat') {
    const level = text.match(/^(?:bat bep|bat lua|bat cong tac) (?:o |muc |o muc |voi )?lua (nho|vua|trung binh|lon|to)(?: |$)/)?.[1];
    if (level === 'nho') return 'low-heat';
    if (level === 'vua' || level === 'trung binh') return 'medium-heat';
    if (level === 'lon' || level === 'to') return 'high-heat';
  }
  return match?.id ?? null;
}

function findMentioned(step: string, ingredients: CoachIngredientInput[]): CoachIngredientInput[] {
  const text = ` ${normalizeVi(step)} `;
  const matches = ingredients.flatMap((item) => {
    const name = normalizeVi(item.name);
    const index = text.indexOf(` ${name} `);
    return name && index >= 0 ? [{ item, index, end: index + name.length }] : [];
  }).sort((a, b) => a.index - b.index || b.end - a.end);
  let previousEnd = -1;
  const distinct = matches.filter(({ index, end }) => {
    if (index < previousEnd) return false;
    previousEnd = end;
    return true;
  });
  return uniqueIngredients(distinct.map(({ item }) => item), 4);
}

function isSeasoningIngredient(item: CoachIngredientInput): boolean {
  const key = ` ${normalizeVi(item.name)} `;
  return SEASONING_WORDS.some((word) => key.includes(` ${word} `));
}

export function actionInstruction(def: CookingActionDef, ingredients: IngredientCue[]): string {
  const names = ingredients.map((ingredient) => ingredient.name).join(', ');
  const values = {
    dish: ingredients[0]?.name ?? 'nguyên liệu',
    all: names || 'các nguyên liệu của bước này',
    amount: 'lượng ghi ở bước này',
  };
  return def.instruction.replace(/\{(dish|all|amount)\}/g, (_, key: keyof typeof values) => values[key]);
}

/** Sinh kịch bản từng bước: ánh xạ câu công thức → hành động + nguyên liệu + hướng dẫn chi tiết. */
export function buildCookingScript(input: CookingScriptInput): CookingStep[] {
  const ingredients = input.ingredients.filter((item) => item.name.trim());
  return (input.steps ?? []).flatMap((step, sourceIndex) => {
    const text = step.trim();
    if (!text) return [];
    const boundaries = /;\s*(?:(?:rồi|sau đó)\s+)?|,?\s+(?:rồi|sau đó)\s+/giu;
    const chunks: string[] = [];
    let start = 0;
    for (const boundary of text.matchAll(boundaries)) {
      const end = boundary.index + boundary[0].length;
      if (!detectCookingAction(text.slice(end))) continue;
      const previous = text.slice(start, boundary.index).trim();
      if (!previous) continue;
      chunks.push(previous);
      start = end;
    }
    chunks.push(text.slice(start).trim());
    return chunks.map((original) => ({ original, sourceIndex }));
  }).map(({ original, sourceIndex }, index) => {
    const detected = detectCookingAction(original);
    const washMeat = (detected === 'wash' || detected === 'rinse' || detected === 'soak') &&
      /(?:^| )(?:thit|ga song|vit song)(?: |$)/.test(normalizeVi(original));
    const action = washMeat ? null : detected;
    const mentioned = findMentioned(original, ingredients);
    const namedLeafy = findMentioned(original, [{ name: 'Rau cải' }, { name: 'Rau muống' }]);
    const selected = mentioned.length
      ? mentioned
      : namedLeafy.length
        ? namedLeafy
      : action === 'season'
        ? uniqueIngredients(ingredients.filter(isSeasoningIngredient), 3)
        : [];
    return {
      index, sourceIndex, original, action,
      ingredients: selected.map(({ name, amount, foodId }) => ({ name, amount: amount?.trim() ?? '', foodId, palette: ingredientPalette(name) })),
    };
  });
}

/** Nhãn pha hiện tại theo khung hình (dùng cho dòng trạng thái dưới hoạt cảnh). */
export function currentPhaseLabel(def: CookingActionDef, frame: number): string {
  const f = ((frame % def.frameCount) + def.frameCount) % def.frameCount;
  const t = f / def.frameCount;
  let label = def.phases[0]?.label ?? '';
  for (const phase of def.phases) {
    if (t + 1e-9 >= phase.at) label = phase.label;
  }
  return label;
}
