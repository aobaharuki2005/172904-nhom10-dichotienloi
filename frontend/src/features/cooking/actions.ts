import { ingredientPalette, normalizeVi, SEASONING_WORDS, type PaletteColor } from './ingredients';

/**
 * Thư viện ~100 thao tác nấu ăn cho người mẫu pixel.
 *
 * Mỗi thao tác gồm:
 * - `scene`: kiểu hoạt cảnh (dùng lại được cho nhiều thao tác cùng nhóm),
 * - `keywords`: từ khóa tiếng Việt đã bỏ dấu để nhận diện từ câu công thức,
 * - `instruction`: câu hướng dẫn động, thay `{dish}` / `{amount}` / `{all}`
 *   bằng nguyên liệu thật của món,
 * - `tip`: mẹo an toàn/ngon hơn.
 *
 * Nhờ vậy cùng một bộ chuyển động có thể dùng cho mọi nguyên liệu: chỉ cần đổi
 * tên, lượng và bảng màu đầu vào.
 */

export const COOKING_ACTION_IDS = [
  'prep',
  'wash',
  'wash_rice',
  'soak',
  'drain',
  'pick_leaves',
  'peel',
  'scrape',
  'deseed',
  'trim',
  'devein',
  'scale_fish',
  'gut_fish',
  'debone',
  'cut_chunks',
  'chop',
  'slice',
  'mince',
  'julienne',
  'dice',
  'shred',
  'grate',
  'crush',
  'pound',
  'separate_egg',
  'beat_egg',
  'mix',
  'whisk',
  'knead',
  'roll',
  'fold',
  'wrap',
  'skewer',
  'flatten',
  'squeeze',
  'mash',
  'blend',
  'thaw',
  'blanch',
  'toast',
  'marinate',
  'toss',
  'season',
  'adjust_seasoning',
  'measure',
  'taste',
  'coat',
  'bread_crumbs',
  'stuff',
  'spread',
  'drizzle',
  'sprinkle',
  'garnish',
  'score',
  'poke',
  'rest',
  'cool',
  'heat',
  'preheat_pan',
  'preheat_oven',
  'boil',
  'simmer',
  'braise',
  'stew',
  'soup',
  'stir',
  'saute',
  'fry',
  'deep_fry',
  'sear',
  'grill',
  'roast',
  'bake',
  'steam',
  'poach',
  'reduce',
  'thicken',
  'caramelize',
  'melt',
  'bloom',
  'skim',
  'reheat',
  'cover',
  'uncover',
  'flip',
  'toss_pan',
  'dry',
  'ferment',
  'pickle',
  'ladle',
  'plate',
  'portion',
  'serve',
  'drain_oil',
  'keep_warm',
  'clean',
  'cook_rice',
  'deodorize',
  'refresh_herbs',
  'finish',
  'rinse',
  'scrub',
  'halve',
  'wedge',
  'baton',
  'rings',
  'diagonal',
  'zest',
  'strain',
  'sift',
  'dissolve',
  'brush',
  'batter',
  'scramble',
  'porridge',
  'double_boil',
  'pressure_cook',
  'air_fry',
  'microwave',
  'pack',
  'remove_shell',
  'chill',
  'freeze',
  'weigh',
  'juice',
  'turn_off',
] as const;

export type CookingActionId = (typeof COOKING_ACTION_IDS)[number];

export type SceneKind =
  | 'prep'
  | 'wash'
  | 'wash_rice'
  | 'soak'
  | 'drain'
  | 'pick'
  | 'peel'
  | 'scrape'
  | 'deseed'
  | 'trim'
  | 'devein'
  | 'scale'
  | 'gut'
  | 'debone'
  | 'cut_chunks'
  | 'chop'
  | 'slice'
  | 'mince'
  | 'julienne'
  | 'dice'
  | 'shred'
  | 'grate'
  | 'crush'
  | 'pound'
  | 'egg_split'
  | 'beat'
  | 'mix'
  | 'whisk'
  | 'knead'
  | 'roll'
  | 'fold'
  | 'wrap'
  | 'skewer'
  | 'press'
  | 'flatten'
  | 'squeeze'
  | 'mash'
  | 'blend'
  | 'thaw'
  | 'blanch'
  | 'toast'
  | 'marinate'
  | 'toss'
  | 'season'
  | 'adjust'
  | 'measure'
  | 'taste'
  | 'coat'
  | 'crumbs'
  | 'stuff'
  | 'spread'
  | 'drizzle'
  | 'sprinkle'
  | 'garnish'
  | 'score'
  | 'poke'
  | 'rest'
  | 'cool'
  | 'heat'
  | 'preheat'
  | 'preheat_oven'
  | 'boil'
  | 'simmer'
  | 'braise'
  | 'stew'
  | 'soup'
  | 'stir'
  | 'saute'
  | 'fry'
  | 'deep_fry'
  | 'sear'
  | 'grill'
  | 'roast'
  | 'bake'
  | 'steam'
  | 'poach'
  | 'reduce'
  | 'thicken'
  | 'caramelize'
  | 'melt'
  | 'bloom'
  | 'skim'
  | 'reheat'
  | 'cover'
  | 'uncover'
  | 'flip'
  | 'toss_pan'
  | 'dry'
  | 'ferment'
  | 'pickle'
  | 'ladle'
  | 'plate'
  | 'portion'
  | 'serve'
  | 'drain_oil'
  | 'keep_warm'
  | 'clean'
  | 'cook_rice'
  | 'deodorize'
  | 'refresh_herbs'
  | 'finish'
  | 'rinse'
  | 'scrub'
  | 'halve'
  | 'wedge'
  | 'baton'
  | 'rings'
  | 'diagonal'
  | 'zest'
  | 'strain'
  | 'sift'
  | 'dissolve'
  | 'brush'
  | 'batter'
  | 'scramble'
  | 'porridge'
  | 'double_boil'
  | 'pressure_cook'
  | 'air_fry'
  | 'microwave'
  | 'pack'
  | 'remove_shell'
  | 'chill'
  | 'freeze'
  | 'weigh'
  | 'juice'
  | 'turn_off';

export type KitchenStation = 'counter' | 'sink' | 'board' | 'bowl' | 'pot' | 'pan' | 'oven' | 'grill' | 'jar' | 'plate';

export interface ActionPhase {
  /** 0..1 vị trí bắt đầu pha trong vòng lặp. */
  at: number;
  label: string;
}

export interface CookingActionDef {
  id: CookingActionId;
  label: string;
  verb: string;
  scene: SceneKind;
  station: KitchenStation;
  tool: string;
  frameCount: number;
  loopSec: number;
  phases: ActionPhase[];
  instruction: string;
  tip: string;
  keywords: string[];
}

interface ActionSpec {
  id: CookingActionId;
  label: string;
  verb: string;
  scene: SceneKind;
  station: KitchenStation;
  tool: string;
  instruction: string;
  tip: string;
  keywords: string[];
  phases?: string[];
  frameCount?: number;
  loopSec?: number;
}

const SPECS: ActionSpec[] = [
  {
    id: 'prep', label: 'Chuẩn bị', verb: 'chuẩn bị nguyên liệu', scene: 'prep', station: 'counter', tool: 'thớt, dao, bát',
    instruction: 'Bày {all} ra mặt bàn sạch cùng thớt, dao và bát. Đong đủ {amount} theo công thức trước khi bắt đầu.',
    tip: 'Sơ chế xong mới bật bếp để tránh cháy; đặt thực phẩm sống riêng với đồ chín.',
    keywords: ['chuan bi', 'bay san', 'sap xep', 'chuan bi nguyen lieu'],
    phases: ['Rửa tay, bày dụng cụ', 'Đong đủ nguyên liệu'],
  },
  {
    id: 'wash', label: 'Rửa sạch', verb: 'rửa nguyên liệu', scene: 'wash', station: 'sink', tool: 'bồn rửa, vòi nước',
    instruction: 'Rửa {dish} ({amount}) dưới vòi nước chảy, xoa nhẹ bề mặt rồi để ráo. Rau ăn sống nên rửa từng lá dưới nước chảy.',
    tip: 'Rửa dưới vòi nước chảy sạch hơn ngâm lâu; không rửa chung thực phẩm sống với đồ đã nấu.',
    keywords: ['rua', 'rua sach', 'xoi sach', 'vo sach', 'lam sach rau'],
    phases: ['Mở vòi nước', 'Xoa nhẹ bề mặt', 'Để ráo'],
  },
  {
    id: 'wash_rice', label: 'Vo gạo', verb: 'vo gạo', scene: 'wash_rice', station: 'pot', tool: 'nồi, tay',
    instruction: 'Cho gạo vào nồi, thêm nước rồi dùng tay khuấy nhẹ và chắt bỏ nước đục. Lặp 2–3 lần đến khi nước gần trong.',
    tip: 'Không vo quá kỹ làm mất vitamin nhóm B; lượng nước nấu tùy loại gạo và độ nở.',
    keywords: ['vo gao', 'xoi gao', 'rua gao', 'vo sach gao', 'wash rice'],
    phases: ['Cho gạo và nước', 'Khuấy nhẹ, chắt nước', 'Vo lại 2–3 lần'],
  },
  {
    id: 'soak', label: 'Ngâm', verb: 'ngâm nguyên liệu', scene: 'soak', station: 'sink', tool: 'tô, nước',
    instruction: 'Ngâm {dish} ({amount}) trong nước sạch theo thời gian phù hợp: rau sống 10–15 phút, nấm khô 20–30 phút, đậu khô 4–8 giờ.',
    tip: 'Ngâm không thay thế việc rửa; sau khi ngâm phải xả lại và để ráo trước khi chế biến.',
    keywords: ['ngam', 'ngam nuoc', 'ngam muoi', 'ngam no', 'ngam mem'],
    phases: ['Cho nước ngập nguyên liệu', 'Ngâm đủ thời gian', 'Xả lại, để ráo'],
  },
  {
    id: 'drain', label: 'Để ráo', verb: 'để ráo nguyên liệu', scene: 'drain', station: 'sink', tool: 'rổ, khăn sạch',
    instruction: 'Đổ {dish} ({amount}) ra rổ, xả lại nước sạch nếu cần rồi lắc nhẹ cho ráo nước trước khi dùng.',
    tip: 'Để ráo kỹ giúp món xào không ra nước; không dùng chung rổ với thực phẩm sống chưa rửa.',
    keywords: ['de rao', 'rao nuoc', 'vot ra', 'vat ra', 'xoc rao'],
    phases: ['Đổ ra rổ', 'Xả lại nước sạch', 'Lắc nhẹ cho ráo'],
  },
  {
    id: 'pick_leaves', label: 'Nhặt rau', verb: 'nhặt và tách lá', scene: 'pick', station: 'bowl', tool: 'rổ, tay',
    instruction: 'Nhặt {dish} ({amount}), tách lá non khỏi cọng già và loại bỏ phần héo, sâu. Rửa lại sau khi nhặt xong.',
    tip: 'Nhặt rau trước khi rửa để loại bỏ đất và phần hỏng; cọng non có thể giữ lại để nấu canh.',
    keywords: ['nhat rau', 'nhat la', 'tach la', 'loai bo la', 'nhat'],
    phases: ['Tách lá khỏi cọng', 'Loại phần héo, sâu', 'Rửa lại'],
  },
  {
    id: 'peel', label: 'Gọt vỏ', verb: 'gọt vỏ nguyên liệu', scene: 'peel', station: 'board', tool: 'dao gọt',
    instruction: 'Gọt/bóc vỏ {dish} ({amount}) thành lớp mỏng, giữ lại phần thịt quả. Đặt nguyên liệu lên thớt để cố định trước khi gọt.',
    tip: 'Gọt hướng lưỡi dao ra xa tay; nguyên liệu tròn nên cắt đôi tạo mặt phẳng trước.',
    keywords: ['got vo', 'got', 'boc vo', 'lat vo', 'bo vo'],
    phases: ['Đặt nguyên liệu cố định', 'Gọt mỏng từ trên xuống', 'Bỏ vỏ, rửa lại'],
  },
  {
    id: 'scrape', label: 'Cạo vỏ', verb: 'cạo sạch vỏ', scene: 'scrape', station: 'board', tool: 'dao, thìa',
    instruction: 'Dùng sống dao hoặc thìa cạo sạch phần vỏ mỏng còn lại của {dish} ({amount}), tránh cạo quá sâu làm mất thịt.',
    tip: 'Với gừng, nghệ, khoai, cạo vỏ theo chiều dọc để dễ kiểm soát lực tay.',
    keywords: ['cao vo', 'cao', 'cao sach', 'cao mong'],
    phases: ['Giữ nguyên liệu chắc tay', 'Cạo sạch phần vỏ', 'Rửa lại'],
  },
  {
    id: 'deseed', label: 'Bỏ hạt', verb: 'bỏ hạt nguyên liệu', scene: 'deseed', station: 'board', tool: 'dao, thìa',
    instruction: 'Bổ đôi {dish} ({amount}) rồi dùng thìa hoặc mũi dao gạt bỏ phần hạt và màng xơ bên trong.',
    tip: 'Bỏ hạt giúp món không bị đắng; phần màng xơ nên lấy sạch trước khi thái.',
    keywords: ['bo hat', 'tach hat', 'lay hat', 'got hat', 'bo ruot'],
    phases: ['Bổ đôi nguyên liệu', 'Gạt bỏ hạt', 'Rửa lại'],
  },
  {
    id: 'trim', label: 'Cắt gốc, tỉa', verb: 'tỉa gốc nguyên liệu', scene: 'trim', station: 'board', tool: 'dao nhỏ',
    instruction: 'Cắt bỏ gốc, cuống hoặc phần dập của {dish} ({amount}); tỉa nhẹ các phần xơ cứng để nguyên liệu chín đều.',
    tip: 'Không cắt quá sâu làm nát rau; phần non có thể giữ lại dùng nấu canh hoặc xào.',
    keywords: ['cat goc', 'tia', 'cat cuong', 'bo goc', 'cat bo'],
    phases: ['Cắt bỏ gốc, cuống', 'Tỉa phần dập', 'Rửa lại'],
  },
  {
    id: 'devein', label: 'Khứa, làm sạch', verb: 'khứa và làm sạch', scene: 'devein', station: 'board', tool: 'dao nhỏ',
    instruction: 'Khứa nhẹ trên mặt {dish} ({amount}) rồi lấy bỏ chỉ đen, màng hoặc phần dơ. Rửa lại thật sạch trước khi nấu.',
    tip: 'Khứa nông để nguyên liệu không bị nát; với tôm, rút chỉ lưng từ đốt thứ hai để dễ hơn.',
    keywords: ['tach chi', 'rut chi', 'lam sach tom', 'khua tom', 'lam ruot tom', 'devein'],
    phases: ['Khứa nhẹ bề mặt', 'Lấy chỉ, màng', 'Rửa sạch'],
  },
  {
    id: 'scale_fish', label: 'Cạo vảy cá', verb: 'cạo vảy cá', scene: 'scale', station: 'sink', tool: 'dao cạo vảy',
    instruction: 'Cạo vảy {dish} ({amount}) từ đuôi lên đầu dưới vòi nước chảy, làm sạch vảy bám trên thân và trong chậu.',
    tip: 'Cạo trong bồn rửa hoặc túi kín để vảy không bắn khắp bếp; rửa tay sau khi chạm cá sống.',
    keywords: ['cao vay', 'cay vay', 'danh vay', 'cay ca'],
    phases: ['Cạo từ đuôi lên đầu', 'Xả sạch vảy', 'Rửa lại thân cá'],
  },
  {
    id: 'gut_fish', label: 'Mổ cá', verb: 'mổ và làm sạch cá', scene: 'gut', station: 'sink', tool: 'dao, kéo',
    instruction: 'Rạch bụng {dish} ({amount}) từ hậu môn lên đầu, lấy bỏ ruột và mang, rửa sạch máu trong bụng dưới vòi nước.',
    tip: 'Không làm vỡ túi mật vì sẽ làm cá đắng; rửa kỹ và bỏ phần đen trong bụng.',
    keywords: ['mo ca', 'lam ca', 'bo ruot', 'mo ruot', 'mo bung'],
    phases: ['Rạch bụng cá', 'Lấy ruột, mang', 'Rửa sạch trong bụng'],
  },
  {
    id: 'debone', label: 'Lọc xương', verb: 'lọc xương nguyên liệu', scene: 'debone', station: 'board', tool: 'dao lọc',
    instruction: 'Dùng dao lọc tách thịt {dish} ({amount}) khỏi xương, đi theo sát xương để giữ miếng thịt nguyên vẹn.',
    tip: 'Vuốt tay tìm xương dăm sau khi lọc; dao phải sắc để không làm nát thịt.',
    keywords: ['loc xuong', 'go xuong', 'tach xuong', 'rut xuong', 'loc ca'],
    phases: ['Xác định đường xương', 'Tách thịt khỏi xương', 'Kiểm tra xương dăm'],
  },
  {
    id: 'cut_chunks', label: 'Cắt khúc', verb: 'cắt nguyên liệu thành khúc', scene: 'cut_chunks', station: 'board', tool: 'dao, thớt',
    instruction: 'Cắt {dish} ({amount}) thành khúc dài khoảng 3–5 cm, đều nhau để khi nấu chín cùng lúc.',
    tip: 'Với cá, cắt khúc sau khi lọc xương; với rau củ, cắt khúc vát để tăng diện tích tiếp xúc.',
    keywords: ['cat khuc', 'chat khuc', 'cat thanh khuc', 'cat mieng lon', 'cat doan'],
    phases: ['Giữ nguyên liệu chắc tay', 'Cắt thành khúc đều', 'Gom phần đã cắt'],
  },
  {
    id: 'chop', label: 'Thái nhỏ', verb: 'thái nhỏ nguyên liệu', scene: 'chop', station: 'board', tool: 'dao, thớt',
    instruction: 'Thái {dish} ({amount}) thành miếng nhỏ đều tay trên thớt. Một tay giữ cuộn tròn đầu ngón tay, tay kia cầm dao thái đều.',
    tip: 'Không đặt đầu ngón tay thẳng dưới lưỡi dao; thái miếng đều nhau để nguyên liệu chín cùng lúc.',
    keywords: ['thai nho', 'bam tho', 'cat nho', 'thai hat', 'cat vun', 'cat', 'thai'],
    phases: ['Giữ chắc nguyên liệu', 'Thái đều tay', 'Gom phần đã thái'],
  },
  {
    id: 'slice', label: 'Thái lát', verb: 'thái lát nguyên liệu', scene: 'slice', station: 'board', tool: 'dao, thớt',
    instruction: 'Thái {dish} ({amount}) thành lát mỏng khoảng 2–3 mm, đều nhau để khi nấu chín đều và đẹp mắt.',
    tip: 'Với rau củ tròn, cắt một lát mỏng làm chân đế để thái an toàn hơn.',
    keywords: ['thai lat', 'cat lat', 'thai mong', 'cat mong', 'thai khoanh'],
    phases: ['Giữ chắc nguyên liệu', 'Thái lát mỏng đều', 'Xếp lát ra đĩa'],
  },
  {
    id: 'mince', label: 'Băm nhuyễn', verb: 'băm nhuyễn nguyên liệu', scene: 'mince', station: 'board', tool: 'dao, thớt',
    instruction: 'Cắt {dish} ({amount}) thành khúc nhỏ rồi băm nhuyễn đều tay trên thớt.',
    tip: 'Băm nguyên liệu thơm như tỏi, hành, gừng trước rồi mới băm thực phẩm khác để không lẫn mùi.',
    keywords: ['bam nhuyen', 'bam nho', 'bam', 'bam nhat', 'bam toi'],
    phases: ['Cắt khúc nhỏ', 'Băm nhuyễn đều', 'Gom vào bát'],
  },
  {
    id: 'julienne', label: 'Thái sợi', verb: 'thái nguyên liệu thành sợi', scene: 'julienne', station: 'board', tool: 'dao, thớt',
    instruction: 'Thái {dish} ({amount}) thành lát mỏng rồi xếp lớp và thái dọc thành sợi dài khoảng 3–5 cm.',
    tip: 'Xếp lát chồng đều và dùng tay cuộn nhẹ để thái sợi nhanh, đều hơn.',
    keywords: ['thai soi', 'cat soi', 'thai soi dai', 'cat soi dai'],
    phases: ['Thái lát mỏng', 'Xếp lớp', 'Thái dọc thành sợi'],
  },
  {
    id: 'dice', label: 'Thái hạt lựu', verb: 'thái nguyên liệu hạt lựu', scene: 'dice', station: 'board', tool: 'dao, thớt',
    instruction: 'Thái {dish} ({amount}) thành lát dày khoảng 1 cm, cắt thành thanh rồi cắt ngang thành hạt lựu đều nhau.',
    tip: 'Giữ kích thước hạt lựu đều để nguyên liệu chín đều và món nhìn gọn hơn.',
    keywords: ['thai hat luu', 'cat hat luu', 'thai khoi', 'cat khoi', 'hat luu'],
    phases: ['Thái lát dày', 'Cắt thành thanh', 'Cắt ngang thành hạt lựu'],
  },
  {
    id: 'shred', label: 'Xé sợi', verb: 'xé nguyên liệu thành sợi', scene: 'shred', station: 'board', tool: 'tay, nĩa',
    instruction: 'Dùng tay hoặc hai nĩa xé {dish} ({amount}) dọc thớ thành sợi vừa ăn.',
    tip: 'Xé theo thớ thịt để miếng không bị dai; với rau, xé tay giúp giữ độ tươi.',
    keywords: ['xe soi', 'xe', 'xuong soi', 'tach soi', 'xe thit'],
    phases: ['Giữ nguyên liệu', 'Xé dọc thớ', 'Gom sợi'],
  },
  {
    id: 'grate', label: 'Bào', verb: 'bào nguyên liệu', scene: 'grate', station: 'board', tool: 'dụng cụ bào',
    instruction: 'Bào {dish} ({amount}) bằng dụng cụ bào theo chiều dài, đặt dụng cụ trên thớt để hứng phần đã bào.',
    tip: 'Bào đến gần tay thì dừng lại để an toàn; bào củ quả cứng trước, mềm sau.',
    keywords: ['bao', 'bao soi', 'bao nho', 'nao', 'bao cu qua'],
    phases: ['Cố định dụng cụ bào', 'Bào đều tay', 'Gom phần đã bào'],
  },
  {
    id: 'crush', label: 'Đập dập', verb: 'đập dập nguyên liệu', scene: 'crush', station: 'board', tool: 'dao, cối',
    instruction: 'Đập dập {dish} ({amount}) bằng mặt dao hoặc chày để nguyên liệu bật mùi thơm trước khi băm/nấu.',
    tip: 'Đập nhẹ để không làm nát nguyên liệu; tỏi, sả, gừng đập dập trước khi phi sẽ thơm hơn.',
    keywords: ['dap dap', 'dap', 'gia so', 'dap toi', 'dap sa'],
    phases: ['Đặt nguyên liệu lên thớt', 'Đập nhẹ', 'Gom lại'],
  },
  {
    id: 'pound', label: 'Giã nhuyễn', verb: 'giã nhuyễn nguyên liệu', scene: 'pound', station: 'counter', tool: 'cối, chày',
    instruction: 'Cho {dish} ({amount}) vào cối, giã đều tay đến khi nhuyễn mịn hoặc đạt độ thô mong muốn.',
    tip: 'Giã từng ít để nguyên liệu không bắn; cối đặt trên khăn ẩm để không trượt.',
    keywords: ['gia nhuyen', 'gia', 'giap', 'gia gio', 'gia thit'],
    phases: ['Cho vào cối', 'Giã đều tay', 'Kiểm tra độ nhuyễn'],
  },
  {
    id: 'separate_egg', label: 'Tách lòng đỏ', verb: 'tách lòng đỏ trứng', scene: 'egg_split', station: 'bowl', tool: 'bát, vỏ trứng',
    instruction: 'Đập đôi vỏ trứng rồi luân phiên chuyển lòng đỏ giữa hai nửa vỏ để lòng trắng chảy xuống bát. Tách {dish} ({amount}).',
    tip: 'Dùng bát sạch, khô; một giọt lòng đỏ lẫn vào lòng trắng có thể làm lòng trắng khó đánh bông.',
    keywords: ['tach long', 'tach trung', 'lay long do', 'long trang', 'tach long do'],
    phases: ['Đập đôi vỏ trứng', 'Chuyển lòng đỏ', 'Tách riêng hai phần'],
  },
  {
    id: 'beat_egg', label: 'Đánh trứng', verb: 'đánh trứng', scene: 'beat', station: 'bowl', tool: 'bát, phới',
    instruction: 'Đánh {dish} ({amount}) trong bát theo vòng tròn đều đến khi lòng đỏ và lòng trắng hòa quyện.',
    tip: 'Đánh nhẹ để ít bọt nếu làm trứng hấp; đánh mạnh nếu muốn trứng bông xốp.',
    keywords: ['danh trung', 'danh deu trung', 'quay trung', 'danh long'],
    phases: ['Cho trứng vào bát', 'Đánh đều tay', 'Kiểm tra hỗn hợp'],
  },
  {
    id: 'mix', label: 'Trộn đều', verb: 'trộn đều nguyên liệu', scene: 'mix', station: 'bowl', tool: 'bát, thìa',
    instruction: 'Cho {all} vào bát và trộn đều bằng thìa, gạt thành bát để nguyên liệu hòa quyện.',
    tip: 'Trộn từ dưới lên để không làm nát nguyên liệu; nếm thử trước khi nêm thêm.',
    keywords: ['tron deu', 'tron', 'tron nguyen lieu', 'mix'],
    phases: ['Cho nguyên liệu vào bát', 'Trộn đều', 'Kiểm tra hỗn hợp'],
  },
  {
    id: 'whisk', label: 'Khuấy đều', verb: 'khuấy đều hỗn hợp', scene: 'whisk', station: 'bowl', tool: 'bát, phới',
    instruction: 'Khuấy {dish} ({amount}) theo vòng tròn liên tục đến khi hỗn hợp mịn, không còn cục.',
    tip: 'Khuấy cùng chiều để hỗn hợp mịn; nếu có bột, rây trước khi cho vào để tránh vón.',
    keywords: ['khuay', 'danh deu', 'quay deu', 'khuay deu', 'danh kem'],
    phases: ['Cho hỗn hợp vào bát', 'Khuấy theo vòng tròn', 'Kiểm tra độ mịn'],
  },
  {
    id: 'knead', label: 'Nhào bột', verb: 'nhào bột', scene: 'knead', station: 'counter', tool: 'mặt bàn, tay',
    instruction: 'Nhào {dish} ({amount}) trên mặt bàn sạch: gấp bột vào giữa, ấn gót tay và xoay khối bột đến khi mịn, đàn hồi.',
    tip: 'Bột đạt khi ấn nhẹ thấy đàn hồi; rắc bột áo từng ít, tránh khô cứng.',
    keywords: ['nhao bot', 'nhoi bot', 'nhan bot', 'nhao'],
    phases: ['Gấp bột vào giữa', 'Ấn và xoay khối bột', 'Kiểm tra độ đàn hồi'],
  },
  {
    id: 'roll', label: 'Cán bột', verb: 'cán bột', scene: 'roll', station: 'board', tool: 'cây cán bột',
    instruction: 'Đặt {dish} ({amount}) lên thớt rắc bột áo, cán đều từ giữa ra hai bên đến độ dày mong muốn.',
    tip: 'Cán nhẹ tay và xoay khối bột để độ dày đều; rắc bột áo để không dính cây cán.',
    keywords: ['can bot', 'can', 'lan bot', 'can mi'],
    phases: ['Rắc bột áo', 'Cán từ giữa ra', 'Kiểm tra độ dày'],
  },
  {
    id: 'fold', label: 'Gấp nhẹ', verb: 'gấp hỗn hợp', scene: 'fold', station: 'bowl', tool: 'bát, spatula',
    instruction: 'Gấp nhẹ {dish} ({amount}) từ đáy bát lên trên bằng spatula, xoay bát và lặp lại đến khi hòa quyện.',
    tip: 'Gấp nhẹ giữ bọt khí; không khuấy mạnh nếu hỗn hợp có lòng trắng trứng đã đánh bông.',
    keywords: ['gap', 'tron nhe', 'fold', 'gap nhe', 'gap bot'],
    phases: ['Đặt spatula dưới đáy', 'Gấp lên trên', 'Xoay bát, lặp lại'],
  },
  {
    id: 'wrap', label: 'Cuốn, gói', verb: 'cuốn và gói nguyên liệu', scene: 'wrap', station: 'board', tool: 'bánh tráng, lá gói',
    instruction: 'Trải bánh tráng/lá gói, cho {all} vào giữa rồi gấp hai mép và cuộn chặt tay đến hết.',
    tip: 'Không cho nhân quá nhiều để dễ cuộn; làm ẩm bánh tráng vừa đủ để không rách.',
    keywords: ['cuon', 'goi', 'cuon ram', 'goi banh', 'cuon goi'],
    phases: ['Trải bánh/lá', 'Cho nhân vào giữa', 'Gấp mép và cuộn'],
  },
  {
    id: 'skewer', label: 'Xiên que', verb: 'xiên nguyên liệu vào que', scene: 'skewer', station: 'board', tool: 'que xiên',
    instruction: 'Xiên {dish} ({amount}) vào que theo từng miếng đều nhau, giữ khoảng cách để nguyên liệu chín đều.',
    tip: 'Ngâm que tre trong nước 10 phút trước khi nướng để không bị cháy; xiên xen kẽ rau củ.',
    keywords: ['xien', 'xien que', 'xau que', 'xien thit'],
    phases: ['Chuẩn bị que xiên', 'Xiên từng miếng', 'Xếp ra đĩa'],
  },
  {
    id: 'flatten', label: 'Dàn, ép mỏng', verb: 'dàn mỏng nguyên liệu', scene: 'press', station: 'board', tool: 'cán, đĩa',
    instruction: 'Dàn/ép {dish} ({amount}) thành miếng mỏng đều khoảng 1–2 cm để chín nhanh và đẹp.',
    tip: 'Ép đều tay để miếng không bị rách; nếu thịt dày, khứa nhẹ vài đường trước khi ép.',
    keywords: ['dan mong', 'ep mong', 'ep det', 'dan', 'dong mong'],
    phases: ['Đặt nguyên liệu lên thớt', 'Ép đều tay', 'Kiểm tra độ dày'],
  },
  {
    id: 'squeeze', label: 'Vắt', verb: 'vắt nguyên liệu', scene: 'squeeze', station: 'sink', tool: 'tay, khăn',
    instruction: 'Dùng tay hoặc khăn sạch vắt {dish} ({amount}) đến khi ráo nước, giữ lại phần nước nếu cần dùng.',
    tip: 'Vắt từng ít để kiểm soát độ ẩm; không vắt quá mạnh làm nát nguyên liệu.',
    keywords: ['vat', 'vat nuoc', 'vat rau', 'vat chanh', 'bop nuoc', 'squeeze'],
    phases: ['Gói nguyên liệu trong khăn', 'Vắt nhẹ', 'Kiểm tra độ ráo'],
  },
  {
    id: 'mash', label: 'Nghiền', verb: 'nghiền nguyên liệu', scene: 'mash', station: 'bowl', tool: 'dĩa, thìa',
    instruction: 'Nghiền {dish} ({amount}) bằng dĩa hoặc thìa đến khi mịn theo độ mong muốn, thêm chút nước nếu quá khô.',
    tip: 'Nghiền khi còn ấm sẽ mịn hơn; không nghiền quá kỹ nếu muốn giữ độ thô.',
    keywords: ['nghien', 'nghien nhat', 'nghien khoai', 'nghien mem', 'tan'],
    phases: ['Cho nguyên liệu vào bát', 'Nghiền đều', 'Kiểm tra độ mịn'],
  },
  {
    id: 'blend', label: 'Xay', verb: 'xay nhuyễn nguyên liệu', scene: 'blend', station: 'counter', tool: 'máy xay',
    instruction: 'Cho {all} vào cối xay, đậy nắp và xay theo từng nhịp ngắn đến khi nhuyễn mịn.',
    tip: 'Không xay quá đầy cối; dừng máy để vét nguyên liệu bám thành cối.',
    keywords: ['xay', 'xay nhuyen', 'xay sinh to', 'xay nhanh'],
    phases: ['Cho vào cối xay', 'Đậy nắp, xay nhịp ngắn', 'Kiểm tra độ mịn'],
  },
  {
    id: 'thaw', label: 'Rã đông', verb: 'rã đông nguyên liệu', scene: 'thaw', station: 'sink', tool: 'tô, nước mát',
    instruction: 'Rã đông {dish} ({amount}) trong ngăn mát hoặc ngâm túi kín trong nước mát; không rã ở nhiệt độ phòng quá lâu.',
    tip: 'Không rã đông bằng nước nóng vì dễ mất an toàn thực phẩm; dùng ngay sau khi rã xong.',
    keywords: ['ra dong', 'gia dong', 'tan dong', 'ra da'],
    phases: ['Cho vào ngăn mát/nước mát', 'Chờ rã hoàn toàn', 'Dùng ngay'],
  },
  {
    id: 'blanch', label: 'Chần', verb: 'chần nguyên liệu', scene: 'blanch', station: 'pot', tool: 'nồi, rổ',
    instruction: 'Đun sôi nước, cho {dish} ({amount}) vào chần 30–60 giây rồi vớt ra ngay, xả nước lạnh để giữ màu.',
    tip: 'Chần nhanh để rau giữ độ giòn, màu xanh; không chần chung với thực phẩm sống khác.',
    keywords: ['chan', 'chan nuoc', 'chan rau', 'chan thit', 'blanch'],
    phases: ['Đun sôi nước', 'Chần nhanh', 'Vớt ra, xả lạnh'],
  },
  {
    id: 'toast', label: 'Nướng bánh mì', verb: 'nướng bánh mì', scene: 'toast', station: 'pan', tool: 'chảo, lò',
    instruction: 'Nướng {dish} ({amount}) trên chảo khô hoặc lò đến khi mặt bánh vàng đều và giòn nhẹ.',
    tip: 'Lửa nhỏ để bánh chín đều, không cháy mặt; lật bánh sau mỗi 1–2 phút.',
    keywords: ['nuong banh mi', 'say banh mi', 'lam gion banh mi', 'nuong gion', 'toast'],
    phases: ['Làm nóng chảo/lò', 'Nướng mặt thứ nhất', 'Lật mặt, nướng vàng'],
  },
  {
    id: 'marinate', label: 'Ướp', verb: 'ướp nguyên liệu', scene: 'marinate', station: 'bowl', tool: 'bát, đũa',
    instruction: 'Cho {dish} ({amount}) vào bát cùng gia vị đã đong, trộn đều và để thấm khoảng 10–15 phút.',
    tip: 'Ướp vừa tay, nếm thử sau khi thấm; không để thực phẩm sống ngoài phòng quá 2 giờ.',
    keywords: ['uop', 'uop gia vi', 'tam gia vi', 'uop thit', 'uop ca'],
    phases: ['Cho nguyên liệu vào bát', 'Rưới gia vị, trộn đều', 'Để thấm 10–15 phút'],
  },
  {
    id: 'toss', label: 'Trộn, xóc', verb: 'trộn đều nguyên liệu', scene: 'toss', station: 'bowl', tool: 'bát, thìa',
    instruction: 'Cho {all} vào bát lớn và xóc/trộn đều tay đến khi nguyên liệu bám đều gia vị.',
    tip: 'Xóc nhẹ để nguyên liệu không nát; trộn ngay trước khi dùng nếu có rau sống.',
    keywords: ['xoc deu rau', 'xoc deu', 'xoc salad', 'xoc', 'dao tron', 'toss'],
    phases: ['Cho nguyên liệu vào bát', 'Xóc/trộn đều', 'Kiểm tra gia vị'],
  },
  {
    id: 'season', label: 'Nêm gia vị', verb: 'nêm nếm gia vị', scene: 'season', station: 'bowl', tool: 'thìa, lọ gia vị',
    instruction: 'Nêm {dish} ({amount}) từng chút một, khuấy đều rồi nếm lại trước khi thêm muối, đường hoặc nước mắm.',
    tip: 'Nêm nhạt hơn khẩu vị một chút trước khi cạn nước; có thể ăn kèm rau để cân bằng vị mặn.',
    keywords: ['nem', 'nem gia vi', 'gia vi', 'them gia vi', 'nem muoi'],
    phases: ['Đong gia vị từng ít', 'Rắc đều, khuấy nhẹ', 'Nếm và chỉnh vị'],
  },
  {
    id: 'adjust_seasoning', label: 'Chỉnh vị', verb: 'chỉnh lại gia vị', scene: 'adjust', station: 'bowl', tool: 'thìa, gia vị',
    instruction: 'Nếm lại {dish} ({amount}) và thêm từng ít muối, đường, nước mắm hoặc nước để cân bằng vị.',
    tip: 'Thêm gia vị khi món còn nóng và nước còn trong nồi; nêm xong khuấy đều rồi nếm lại.',
    keywords: ['chinh vi', 'them muoi', 'them duong', 'them mam', 'can bang vi', 'nem lai'],
    phases: ['Nếm thử', 'Thêm từng ít gia vị', 'Khuấy đều, nếm lại'],
  },
  {
    id: 'measure', label: 'Đong, rót', verb: 'đong và rót nguyên liệu', scene: 'measure', station: 'pot', tool: 'cốc đong, thìa',
    instruction: 'Đong {amount} cho {dish} vào cốc, rót từ từ vào nồi cùng {all}. Điều chỉnh lượng nước vừa ngập nguyên liệu khoảng 2–3 cm.',
    tip: 'Rót từ từ theo thành nồi để tránh bắn nước nóng; nếu dùng nước dùng, hớt bọt sau khi sôi.',
    keywords: ['dong', 'do luong', 'rot nuoc', 'cho nuoc', 'them nuoc', 'cham nuoc'],
    phases: ['Đong đủ lượng vào cốc', 'Rót từ từ vào nồi', 'Khuấy đều'],
  },
  {
    id: 'taste', label: 'Nếm thử', verb: 'nếm thử món ăn', scene: 'taste', station: 'bowl', tool: 'thìa, bát',
    instruction: 'Múc một ít {dish} ({amount}) ra thìa, để nguội bớt rồi nếm thử và điều chỉnh gia vị.',
    tip: 'Nếm khi món còn nóng nhưng đừng hớp trực tiếp từ nồi; dùng thìa sạch để tránh nhiễm khuẩn.',
    keywords: ['nem thu', 'thu vi', 'nếm thử', 'noi thu', 'thu mon'],
    phases: ['Múc một ít ra thìa', 'Để nguội bớt', 'Nếm và điều chỉnh'],
  },
  {
    id: 'coat', label: 'Áo bột', verb: 'áo nguyên liệu với bột', scene: 'coat', station: 'bowl', tool: 'bát bột',
    instruction: 'Lăn {dish} ({amount}) qua bát bột mì/bột năng đã rây để phủ đều một lớp mỏng.',
    tip: 'Rũ bớt bột thừa trước khi chiên; áo bột ngay trước khi chiên để lớp bột không bị ướt.',
    keywords: ['ao bot', 'lan bot', 'phu bot', 'tam bot', 'ao bot mi'],
    phases: ['Rây bột vào bát', 'Lăn nguyên liệu', 'Rũ bột thừa'],
  },
  {
    id: 'bread_crumbs', label: 'Lăn bột chiên xù', verb: 'lăn bột chiên xù', scene: 'crumbs', station: 'bowl', tool: 'bát bột chiên xù',
    instruction: 'Nhúng {dish} ({amount}) qua trứng rồi lăn đều trong bát bột chiên xù, ấn nhẹ để bột bám chắc.',
    tip: 'Dùng một tay ướt, một tay khô để bột không dính thành cục; chiên ngay sau khi lăn.',
    keywords: ['lan bot chien xu', 'chien xu', 'ao bot chien', 'lan bot mi', 'bot chien xu'],
    phases: ['Nhúng qua trứng', 'Lăn bột chiên xù', 'Ấn nhẹ cho bám'],
  },
  {
    id: 'stuff', label: 'Nhồi', verb: 'nhồi nhân vào nguyên liệu', scene: 'stuff', station: 'board', tool: 'thìa, tay',
    instruction: 'Mở phần đã khứa của {dish} ({amount}) rồi nhồi {all} vào giữa, ấn nhẹ để nhân không tràn.',
    tip: 'Không nhồi quá đầy vì nhân sẽ nở khi nấu; dùng tăm cố định nếu miệng nguyên liệu dễ mở.',
    keywords: ['nhoi', 'nhet', 'nhoi thit', 'nhoi nhan', 'nhoi ca'],
    phases: ['Mở phần đã khứa', 'Nhồi nhân vào', 'Ấn nhẹ, cố định'],
  },
  {
    id: 'spread', label: 'Phết', verb: 'phết nguyên liệu lên bề mặt', scene: 'spread', station: 'board', tool: 'dao phết, thìa',
    instruction: 'Dùng thìa/dao phết {dish} ({amount}) thành lớp mỏng đều trên mặt bánh hoặc nguyên liệu nền.',
    tip: 'Phết khi bánh còn ấm để dễ dàn đều; không phết quá dày làm bánh mềm.',
    keywords: ['phet', 'phết', 'tram', 'bo phet', 'phet bo'],
    phases: ['Lấy một ít nguyên liệu', 'Phết đều mặt bánh', 'Dàn mỏng lớp cuối'],
  },
  {
    id: 'drizzle', label: 'Rưới', verb: 'rưới sốt hoặc dầu', scene: 'drizzle', station: 'bowl', tool: 'thìa, chai sốt',
    instruction: 'Rưới đều {dish} ({amount}) lên món theo vòng tròn, lượng vừa đủ để phủ mặt mà không làm món bị ngập.',
    tip: 'Rưới sau khi bày món để giữ màu sốt; dùng thìa nhỏ để kiểm soát lượng.',
    keywords: ['ruoi', 'tuoi', 'ruoi sot', 'ruoi dau', 'rau sot'],
    phases: ['Lấy sốt/dầu', 'Rưới theo vòng tròn', 'Kiểm tra lượng phủ'],
  },
  {
    id: 'sprinkle', label: 'Rắc', verb: 'rắc gia vị hoặc rau thơm', scene: 'sprinkle', station: 'bowl', tool: 'tay, lọ rắc',
    instruction: 'Rắc đều {dish} ({amount}) lên mặt món bằng đầu ngón tay hoặc lọ rắc, tránh dồn một chỗ.',
    tip: 'Rắc rau thơm ngay trước khi dùng để giữ mùi; tiêu và muối nên rắc từng ít.',
    keywords: ['rac', 'rac muoi', 'rac tieu', 'rac hanh', 'rac rau'],
    phases: ['Lấy một ít nguyên liệu', 'Rắc đều mặt món', 'Kiểm tra độ phủ'],
  },
  {
    id: 'garnish', label: 'Trang trí', verb: 'trang trí món ăn', scene: 'garnish', station: 'plate', tool: 'rau thơm, ớt',
    instruction: 'Xếp rau thơm, lát ớt hoặc nguyên liệu {dish} ({amount}) lên mặt món thành điểm nhấn gọn mắt.',
    tip: 'Trang trí bằng nguyên liệu ăn được; lau sạch miệng đĩa trước khi mang ra bàn.',
    keywords: ['trang tri', 'trang tri mon', 'them rau thom', 'rau thom', 'diem nhan'],
    phases: ['Chọn điểm nhấn', 'Xếp rau/ớt', 'Lau miệng đĩa'],
  },
  {
    id: 'score', label: 'Khứa, rạch', verb: 'khứa bề mặt nguyên liệu', scene: 'score', station: 'board', tool: 'dao nhỏ',
    instruction: 'Khứa nhẹ các đường chéo trên mặt {dish} ({amount}) sâu khoảng 0,5 cm để gia vị thấm và món chín đều.',
    tip: 'Khứa nông, đều nhau; không khứa quá sâu làm miếng nguyên liệu bị rời.',
    keywords: ['khua', 'rach', 'cat nhe', 'khia', 'khua ca'],
    phases: ['Giữ nguyên liệu chắc tay', 'Khứa các đường chéo', 'Kiểm tra độ sâu'],
  },
  {
    id: 'poke', label: 'Chọc lỗ', verb: 'chọc lỗ nguyên liệu', scene: 'poke', station: 'board', tool: 'nĩa, tăm',
    instruction: 'Dùng nĩa/tăm chọc vài lỗ nhỏ trên {dish} ({amount}) để gia vị thấm đều và nguyên liệu không bị phồng.',
    tip: 'Chọc lỗ trước khi ướp hoặc nướng; không chọc quá nhiều làm mất nước.',
    keywords: ['choc lo', 'xam', 'cham lo', 'xam thit', 'choc'],
    phases: ['Giữ nguyên liệu', 'Chọc lỗ đều', 'Kiểm tra bề mặt'],
  },
  {
    id: 'rest', label: 'Để nghỉ', verb: 'để nguyên liệu nghỉ', scene: 'rest', station: 'counter', tool: 'khăn, đĩa',
    instruction: 'Để {dish} ({amount}) nghỉ trên đĩa/khăn khoảng 5–10 phút cho ổn định trước khi cắt hoặc dùng tiếp.',
    tip: 'Để nghỉ giúp thịt giữ nước; che nhẹ bằng khăn sạch để không bị khô mặt.',
    keywords: ['de nghi', 'nghi', 'de yen', 'cho nghi', 'rest'],
    phases: ['Đặt lên đĩa/khăn', 'Che nhẹ', 'Chờ 5–10 phút'],
  },
  {
    id: 'cool', label: 'Làm nguội', verb: 'làm nguội món ăn', scene: 'cool', station: 'pot', tool: 'nồi, khay',
    instruction: 'Tắt bếp, mở nắp và để {dish} ({amount}) nguội bớt; có thể chia ra khay nông để nguội nhanh hơn.',
    tip: 'Không đậy kín khi còn nóng vì hơi nước đọng làm món bị nhạt; cất ngăn mát khi đã nguội.',
    keywords: ['lam nguoi', 'de nguoi', 'nguoi bot', 'tan nhiet', 'nguoi'],
    phases: ['Tắt bếp, mở nắp', 'Chia ra khay', 'Để nguội bớt'],
  },
  {
    id: 'heat', label: 'Bật bếp', verb: 'bật bếp và làm nóng dụng cụ', scene: 'heat', station: 'pot', tool: 'bếp, nồi',
    instruction: 'Bật bếp, đặt dụng cụ nấu lên vùng nấu và điều chỉnh lửa vừa. Đợi dụng cụ nóng đều rồi mới cho {all} vào.',
    tip: 'Không để tay gần lửa; lau khô đáy nồi/chảo trước khi đặt lên bếp để tránh dầu nước bắn.',
    keywords: ['bat bep', 'bat lua', 'bat cong tac', 'mo bep', 'bat gas'],
    phases: ['Vặn núm bật bếp', 'Đặt dụng cụ lên bếp', 'Điều chỉnh lửa vừa'],
  },
  {
    id: 'turn_off', label: 'Tắt bếp', verb: 'tắt bếp sau khi nấu', scene: 'turn_off', station: 'pan', tool: 'núm bếp, khăn',
    instruction: 'Vặn núm bếp về vị trí tắt sau khi hoàn tất món với {dish} ({amount}), đặt khăn lót tay nếu vừa nấu xong.',
    tip: 'Kiểm tra cảm giác lửa đã tắt hẳn và không để tay ướt gần núm bếp; tắt bếp ngay khi món đã chín tới.',
    keywords: ['tat bep', 'tat lua', 'tat cong tac', 'ngung dun', 'turn off'],
    phases: ['Vặn núm về vị trí tắt', 'Kiểm tra lửa đã tắt hẳn'],
  },
  {
    id: 'preheat_pan', label: 'Làm nóng chảo', verb: 'làm nóng chảo', scene: 'preheat', station: 'pan', tool: 'chảo, bếp',
    instruction: 'Đặt chảo lên bếp, bật lửa vừa và đợi khoảng 1–2 phút đến khi chảo nóng đều rồi mới thêm dầu và {all}.',
    tip: 'Thử bằng vài giọt nước: nước lăn tròn là chảo đủ nóng; không đun chảo khô quá lâu.',
    keywords: ['lam nong chao', 'lam nong noi', 'dun nong chao', 'preheat', 'chao nong'],
    phases: ['Đặt chảo lên bếp', 'Đợi chảo nóng đều', 'Thêm dầu, cho nguyên liệu'],
  },
  {
    id: 'preheat_oven', label: 'Làm nóng lò', verb: 'làm nóng lò nướng', scene: 'preheat_oven', station: 'oven', tool: 'lò nướng',
    instruction: 'Bật lò ở nhiệt độ công thức yêu cầu và đợi 10–15 phút để lò nóng đều trước khi cho {all} vào nướng.',
    tip: 'Dùng nhiệt kế lò nếu có; xếp khay ở giữa lò để món chín đều.',
    keywords: ['lam nong lo', 'preheat oven', 'bat lo', 'lam nong oven'],
    phases: ['Bật lò, chọn nhiệt độ', 'Đợi lò nóng đều', 'Cho khay vào giữa lò'],
  },
  {
    id: 'boil', label: 'Luộc, nấu', verb: 'luộc nguyên liệu', scene: 'boil', station: 'pot', tool: 'nồi, đũa',
    instruction: 'Cho {dish} ({amount}) vào nồi với lượng nước vừa ăn (ngập nguyên liệu khoảng 2–3 cm). Đun sôi rồi hạ lửa vừa nấu đến khi chín mềm.',
    tip: 'Không đậy kín khi nấu canh rau xanh để giữ màu; khuấy nhẹ để nguyên liệu không dính đáy nồi.',
    keywords: ['luoc', 'nau', 'dun soi', 'nau chin', 'nau mem'],
    phases: ['Cho nước và nguyên liệu', 'Đun sôi', 'Hạ lửa nấu chín'],
  },
  {
    id: 'simmer', label: 'Kho, hầm', verb: 'kho nguyên liệu', scene: 'simmer', station: 'pot', tool: 'nồi, nắp',
    instruction: 'Kho {dish} ({amount}) trên lửa nhỏ, đậy nắp, thỉnh thoảng mở nắp đảo nhẹ để nguyên liệu thấm đều và nước không cháy cạn.',
    tip: 'Kiểm tra lượng nước khi kho lâu; thêm nước ấm nếu cần thay vì nước lạnh để món không bị cứng.',
    keywords: ['kho', 'ham', 'rim', 'kho nho lua', 'ham nho lua'],
    phases: ['Cho nguyên liệu và nước', 'Đun sôi rồi hạ lửa nhỏ', 'Đậy nắp, kho nhỏ lửa'],
  },
  {
    id: 'braise', label: 'Kho đậm', verb: 'kho đậm nguyên liệu', scene: 'braise', station: 'pot', tool: 'nồi, nắp',
    instruction: 'Kho {dish} ({amount}) với nước mắm, đường và nước màu trên lửa nhỏ đến khi nước sánh lại và thấm đều.',
    tip: 'Nêm nhạt trước, nêm lại khi nước đã rút; trở mặt nguyên liệu để thấm đều hai bên.',
    keywords: ['kho dam', 'kho nuoc dua', 'kho giam', 'braise', 'kho rim', 'kho thit', 'kho ca', 'kho tau', 'kho tieu'],
    phases: ['Ướp và cho vào nồi', 'Kho lửa nhỏ', 'Rút nước đến khi sánh'],
  },
  {
    id: 'stew', label: 'Hầm nhừ', verb: 'hầm nhừ nguyên liệu', scene: 'stew', station: 'pot', tool: 'nồi, nắp',
    instruction: 'Hầm {dish} ({amount}) với nước ngập mặt trên lửa nhỏ 45–90 phút đến khi nguyên liệu mềm nhừ.',
    tip: 'Giữ nước sôi lăn tăn, không đun sôi mạnh làm nước cạn; kiểm tra độ mềm bằng đũa.',
    keywords: ['ham nhu', 'ham mem', 'ninh', 'ham lau', 'ham mem'],
    phases: ['Cho nước ngập mặt', 'Đun sôi rồi hạ lửa', 'Hầm đến khi mềm nhừ'],
  },
  {
    id: 'soup', label: 'Nấu canh', verb: 'nấu canh', scene: 'soup', station: 'pot', tool: 'nồi, muôi',
    instruction: 'Đun sôi nước, cho {all} vào nấu canh với lửa vừa; nêm gia vị vừa ăn và tắt bếp khi rau vừa chín.',
    tip: 'Cho rau vào sau cùng để giữ màu xanh; canh chua nên nêm chua ngọt cân bằng trước khi tắt bếp.',
    keywords: ['nau canh', 'canh', 'nau soup', 'nau sup', 'nau canh chua'],
    phases: ['Đun sôi nước', 'Cho nguyên liệu vào', 'Nêm vừa ăn, tắt bếp'],
  },
  {
    id: 'stir', label: 'Xào', verb: 'xào nguyên liệu', scene: 'stir', station: 'pan', tool: 'chảo, xẻng',
    instruction: 'Làm nóng chảo với một chút dầu, cho {dish} ({amount}) vào đảo đều tay trên lửa vừa khoảng 2–3 phút đến khi chín tới.',
    tip: 'Lửa lớn và đảo nhanh giúp rau xào giữ màu xanh, không ra nhiều nước; không đổ nguyên liệu ướt vào dầu nóng.',
    keywords: ['xao', 'xao deu', 'dao deu', 'xao nhanh', 'xao rau'],
    phases: ['Làm nóng chảo, thêm dầu', 'Cho nguyên liệu, đảo đều', 'Nêm vừa, tắt bếp'],
  },
  {
    id: 'saute', label: 'Phi thơm', verb: 'phi thơm gia vị', scene: 'saute', station: 'pan', tool: 'chảo, xẻng',
    instruction: 'Cho dầu vào chảo, đợi dầu nóng rồi cho {dish} ({amount}) vào phi thơm trên lửa vừa, đảo liên tục để không cháy.',
    tip: 'Hành, tỏi, sả chỉ cần phi đến khi dậy mùi; lửa quá lớn sẽ làm cháy đắng.',
    keywords: ['phi thom', 'phi hanh', 'phi toi', 'them dau phi', 'phi sa'],
    phases: ['Làm nóng dầu', 'Cho gia vị vào', 'Phi đến khi dậy mùi'],
  },
  {
    id: 'fry', label: 'Chiên, áp chảo', verb: 'chiên nguyên liệu', scene: 'fry', station: 'pan', tool: 'chảo, xẻng',
    instruction: 'Làm nóng chảo với lượng dầu vừa đủ, cho {dish} ({amount}) vào chiên/áp chảo và lật đều đến khi chín vàng hai mặt.',
    tip: 'Dùng chảo chống dính và lửa vừa để hạn chế dầu bắn; thấm bớt dầu sau khi chiên.',
    keywords: ['chien', 'ap chao', 'ran', 'chien vang', 'chien trung'],
    phases: ['Làm nóng dầu vừa đủ', 'Cho nguyên liệu vào chảo', 'Lật đều hai mặt'],
  },
  {
    id: 'deep_fry', label: 'Chiên ngập dầu', verb: 'chiên ngập dầu', scene: 'deep_fry', station: 'pot', tool: 'nồi sâu, rổ',
    instruction: 'Đun dầu trong nồi sâu đến khoảng 170–180°C, cho {dish} ({amount}) vào chiên ngập đến khi vàng giòn rồi vớt ra giấy thấm dầu.',
    tip: 'Không chiên quá nhiều cùng lúc làm dầu nguội; thử một miếng nhỏ trước khi chiên cả mẻ.',
    keywords: ['chien ngap dau', 'chien gion', 'ran ngap dau', 'chien xu', 'chien ngap'],
    phases: ['Đun dầu đủ nóng', 'Chiên ngập đến vàng', 'Vớt ra thấm dầu'],
  },
  {
    id: 'sear', label: 'Áp chảo cháy cạnh', verb: 'áp chảo tạo lớp cháy cạnh', scene: 'sear', station: 'pan', tool: 'chảo gang',
    instruction: 'Làm nóng chảo thật nóng, cho {dish} ({amount}) vào áp mỗi mặt 1–2 phút đến khi tạo lớp cháy cạnh màu nâu.',
    tip: 'Không lật nhiều lần; lau khô mặt nguyên liệu trước khi áp để lớp cháy đẹp hơn.',
    keywords: ['ap chao chay canh', 'sear', 'chay canh', 'ap mat', 'ap chao nong'],
    phases: ['Làm nóng chảo thật nóng', 'Áp mặt thứ nhất', 'Lật mặt, áp cháy cạnh'],
  },
  {
    id: 'grill', label: 'Nướng vỉ', verb: 'nướng trên vỉ', scene: 'grill', station: 'grill', tool: 'vỉ nướng, than',
    instruction: 'Xếp {dish} ({amount}) lên vỉ nướng đã nóng, trở đều hai mặt và quét chút dầu để không bị khô.',
    tip: 'Nướng trên than hồng, không nướng trên lửa lớn; trở mặt thường xuyên để chín đều.',
    keywords: ['nuong vi', 'nuong than', 'bbq', 'nuong than hong', 'nuong tren vi'],
    phases: ['Đốt than, làm nóng vỉ', 'Xếp nguyên liệu lên vỉ', 'Trở đều, quét dầu'],
  },
  {
    id: 'roast', label: 'Nướng lò', verb: 'nướng trong lò', scene: 'roast', station: 'oven', tool: 'lò nướng, khay',
    instruction: 'Xếp {dish} ({amount}) lên khay, cho vào lò đã làm nóng và nướng theo nhiệt độ/thời gian công thức, trở mặt giữa chừng.',
    tip: 'Không mở lò quá nhiều lần; dùng giấy bạc che mặt nếu món vàng quá nhanh.',
    keywords: ['nuong lo', 'nuong oven', 'quay lo', 'roast', 'nuong trong lo', 'nuong thit', 'nuong ga', 'nuong rau', 'nuong'],
    phases: ['Xếp khay, nêm gia vị', 'Nướng trong lò', 'Trở mặt, kiểm tra chín'],
  },
  {
    id: 'bake', label: 'Nướng bánh', verb: 'nướng bánh trong lò', scene: 'bake', station: 'oven', tool: 'lò nướng, khuôn',
    instruction: 'Đổ khuôn bánh {dish} ({amount}) vào khuôn đã lót giấy và nướng ở nhiệt độ công thức đến khi mặt bánh vàng và tăm khô.',
    tip: 'Rây bột và trộn đều trước khi nướng; kiểm tra bằng tăm ở giữa bánh.',
    keywords: ['nuong banh', 'bake', 'nuong khuon', 'nuong banh keo', 'nuong banh quy'],
    phases: ['Chuẩn bị khuôn', 'Nướng ở nhiệt độ công thức', 'Kiểm tra bằng tăm'],
  },
  {
    id: 'steam', label: 'Hấp', verb: 'hấp nguyên liệu', scene: 'steam', station: 'pot', tool: 'xửng hấp, nồi',
    instruction: 'Đun sôi nước dưới xửng, xếp {dish} ({amount}) lên vỉ rồi đậy nắp hấp khoảng 10–15 phút đến khi chín mềm.',
    tip: 'Không mở vòi hấp quá nhiều lần; dùng đũa kiểm tra phần dày nhất trước khi lấy ra.',
    keywords: ['hap', 'xung hap', 'noi hap', 'hap cach thuy', 'hap banh'],
    phases: ['Đun sôi nước dưới xửng', 'Cho nguyên liệu vào xửng', 'Đậy nắp, hấp chín'],
  },
  {
    id: 'poach', label: 'Om, chần nước', verb: 'om nguyên liệu trong nước', scene: 'poach', station: 'pot', tool: 'nồi, muôi',
    instruction: 'Giữ nước ở nhiệt độ sôi lăn tăn, thả nhẹ {dish} ({amount}) vào và om 3–6 phút đến khi chín mềm.',
    tip: 'Không để nước sôi mạnh làm nguyên liệu vỡ; dùng muôi múc nhẹ khi lấy ra.',
    keywords: ['om', 'om trung', 'poach', 'chan nuoc', 'om ca'],
    phases: ['Giữ nước sôi lăn tăn', 'Thả nhẹ nguyên liệu', 'Om đến khi chín'],
  },
  {
    id: 'reduce', label: 'Rút nước, cô đặc', verb: 'rút nước làm đặc sốt', scene: 'reduce', station: 'pot', tool: 'nồi, thìa',
    instruction: 'Mở nắp và đun {dish} ({amount}) trên lửa vừa để nước rút bớt, khuấy nhẹ đến khi sốt sánh theo ý muốn.',
    tip: 'Hạ lửa khi sốt bắt đầu sánh; khuấy đều để không cháy đáy nồi.',
    keywords: ['rut nuoc', 'co dac', 'can nuoc', 'nau can', 'rut sot'],
    phases: ['Mở nắp, tăng lửa vừa', 'Đun đến khi nước rút', 'Khuấy nhẹ, kiểm tra độ sánh'],
  },
  {
    id: 'thicken', label: 'Tạo độ sánh', verb: 'làm sánh nước sốt', scene: 'thicken', station: 'pot', tool: 'nồi, thìa, bột',
    instruction: 'Pha bột năng/bột bắp với nước lạnh rồi từ từ rót vào {dish} ({amount}) đang sôi, khuấy đều đến khi sánh.',
    tip: 'Pha bột với nước lạnh trước khi cho vào để không vón; tắt bếp khi đạt độ sánh mong muốn.',
    keywords: ['tao do sanh', 'lam sanh', 'pha bot', 'them bot', 'do sanh'],
    phases: ['Pha bột với nước lạnh', 'Rót từ từ vào nồi', 'Khuấy đến khi sánh'],
  },
  {
    id: 'caramelize', label: 'Thắng đường', verb: 'thắng đường làm nước màu', scene: 'caramelize', station: 'pan', tool: 'chảo, thìa',
    instruction: 'Cho đường và chút nước vào chảo, đun lửa nhỏ đến khi đường tan và chuyển màu cánh gián thì cho nước ấm vào.',
    tip: 'Không khuấy quá mạnh khi đường đang chuyển màu; đeo găng khi cho nước vào vì sẽ bắn.',
    keywords: ['thang duong', 'caramel', 'dun duong', 'chung duong', 'nuoc mau'],
    phases: ['Cho đường và nước', 'Đun đến màu cánh gián', 'Cho nước ấm, khuấy đều'],
  },
  {
    id: 'melt', label: 'Đun chảy', verb: 'đun chảy nguyên liệu', scene: 'melt', station: 'pan', tool: 'chảo, thìa',
    instruction: 'Cho {dish} ({amount}) vào chảo/chén và đun lửa nhỏ đến khi tan chảy hoàn toàn, khuấy nhẹ.',
    tip: 'Đun cách thủy nếu nguyên liệu dễ cháy; không để nước lọt vào vì sẽ làm tách dầu.',
    keywords: ['dun chay', 'lam chay', 'chay bo', 'tan chay', 'dun bo'],
    phases: ['Cho vào chảo/chén', 'Đun lửa nhỏ', 'Khuấy đến khi tan chảy'],
  },
  {
    id: 'bloom', label: 'Đun nước dùng', verb: 'đun nước dùng', scene: 'bloom', station: 'pot', tool: 'nồi, muôi',
    instruction: 'Đun {dish} ({amount}) đến khi nước dùng sôi nhẹ, hớt bọt và giữ lửa nhỏ để nước dùng trong.',
    tip: 'Không khuấy mạnh nước dùng; hớt bọt thường xuyên để nước trong và thơm.',
    keywords: ['nuoc dung', 'dun nuoc dung', 'bloom', 'nau xuong', 'nuoc sup'],
    phases: ['Cho nước dùng vào nồi', 'Đun sôi nhẹ', 'Hớt bọt, giữ lửa nhỏ'],
  },
  {
    id: 'skim', label: 'Hớt bọt', verb: 'hớt bọt nước dùng', scene: 'skim', station: 'pot', tool: 'muôi, vá',
    instruction: 'Dùng muôi/vá hớt bọt và mỡ nổi trên mặt {dish} ({amount}) khi nước sôi, lặp lại vài lần.',
    tip: 'Hớt bọt khi nước mới sôi để nước dùng trong; không khuấy bọt xuống dưới.',
    keywords: ['hot bot', 'vo bot', 'hot', 'bo bot', 'hot bo'],
    phases: ['Đợi bọt nổi lên', 'Hớt bọt bằng muôi', 'Lặp lại vài lần'],
  },
  {
    id: 'reheat', label: 'Hâm nóng', verb: 'hâm nóng lại món ăn', scene: 'reheat', station: 'pot', tool: 'nồi, lò vi sóng',
    instruction: 'Cho {dish} ({amount}) vào nồi hoặc lò vi sóng và hâm nóng đến khi nóng đều, khuấy giữa chừng nếu cần.',
    tip: 'Chỉ hâm phần sẽ ăn; không hâm đi hâm lại nhiều lần vì dễ mất an toàn thực phẩm.',
    keywords: ['ham nong', 'ham lai', 'dun lai', 'lam nong lai', 'reheat'],
    phases: ['Cho món vào dụng cụ', 'Hâm đến khi nóng đều', 'Khuấy/kiểm tra giữa chừng'],
  },
  {
    id: 'cover', label: 'Đậy nắp', verb: 'đậy nắp nồi', scene: 'cover', station: 'pot', tool: 'nắp nồi',
    instruction: 'Đậy nắp {dish} ({amount}) và giữ lửa nhỏ để hơi nước không thoát ra quá nhanh.',
    tip: 'Nghiêng nắp khi mở để hơi nước không nhỏ vào món; dùng nắp có lỗ thoát hơi nếu cần.',
    keywords: ['day nap', 'day vung', 'dap nap', 'day noi'],
    phases: ['Cầm nắp bằng khăn', 'Đậy kín nồi', 'Hạ lửa nhỏ'],
  },
  {
    id: 'uncover', label: 'Mở nắp', verb: 'mở nắp nồi', scene: 'uncover', station: 'pot', tool: 'nắp nồi, khăn',
    instruction: 'Dùng khăn mở nắp {dish} ({amount}), nghiêng nắp để hơi nước chảy ra ngoài và khuấy nhẹ món.',
    tip: 'Mở nắp hướng ra xa mặt để tránh bỏng hơi nước; đặt nắp úp lên khăn sạch.',
    keywords: ['mo nap', 'mo vung', 'lay nap', 'mo noi'],
    phases: ['Cầm nắp bằng khăn', 'Nghiêng nắp, mở ra', 'Khuấy nhẹ món'],
  },
  {
    id: 'flip', label: 'Lật mặt', verb: 'lật mặt nguyên liệu', scene: 'flip', station: 'pan', tool: 'xẻng, chảo',
    instruction: 'Dùng xẻng lật mặt {dish} ({amount}) khi mặt dưới đã vàng, lật nhẹ để miếng không bị vỡ.',
    tip: 'Chờ mặt dưới đủ vàng mới lật; lật một lần thay vì đảo liên tục.',
    keywords: ['lat mat', 'lat', 'tro mat', 'flip', 'lat mieng'],
    phases: ['Chờ mặt dưới vàng', 'Luồn xẻng dưới miếng', 'Lật nhẹ sang mặt kia'],
  },
  {
    id: 'toss_pan', label: 'Xóc chảo', verb: 'xóc chảo', scene: 'toss_pan', station: 'pan', tool: 'chảo',
    instruction: 'Cầm chảo và xóc nhẹ để {dish} ({amount}) đảo đều, tung nguyên liệu lên rồi hứng lại trong chảo.',
    tip: 'Xóc chảo trên lửa vừa, không tung quá cao; giữ tay khô và chắc để tránh bỏng.',
    keywords: ['xoc chao', 'xoc', 'nhay chao', 'tung chao', 'xoc thuc an'],
    phases: ['Cầm chắc chảo', 'Xóc nguyên liệu lên', 'Hứng lại trong chảo'],
  },
  {
    id: 'dry', label: 'Rang, sấy khô', verb: 'rang khô nguyên liệu', scene: 'dry', station: 'pan', tool: 'chảo khô, thìa',
    instruction: 'Cho {dish} ({amount}) vào chảo khô, rang trên lửa nhỏ và đảo đều đến khi khô, thơm.',
    tip: 'Rang lửa nhỏ để không cháy; đổ ra đĩa ngay khi đạt độ thơm mong muốn.',
    keywords: ['rang', 'say', 'rang kho', 'say kho', 'rang thom'],
    phases: ['Làm nóng chảo khô', 'Cho nguyên liệu vào', 'Đảo đều đến khi thơm'],
  },
  {
    id: 'ferment', label: 'Lên men', verb: 'lên men nguyên liệu', scene: 'ferment', station: 'jar', tool: 'hũ thủy tinh, nắp',
    instruction: 'Xếp {dish} ({amount}) vào hũ sạch cùng nước muối/nước đường, đậy kín và để nơi thoáng mát cho lên men.',
    tip: 'Dùng hũ sạch, khô; nguyên liệu phải ngập trong nước và không lấy bằng thìa ướt.',
    keywords: ['len men', 'muoi chua', 'ferment', 'u chua', 'lam dua chua'],
    phases: ['Xếp nguyên liệu vào hũ', 'Rót nước muối/đường', 'Đậy kín, để lên men'],
  },
  {
    id: 'pickle', label: 'Ngâm chua', verb: 'ngâm chua nguyên liệu', scene: 'pickle', station: 'jar', tool: 'hũ, giấm đường',
    instruction: 'Cho {dish} ({amount}) vào hũ, rót hỗn hợp giấm – đường – muối đã đun tan và để nguội ngập mặt, đậy kín.',
    tip: 'Để nguội nước ngâm trước khi rót; nguyên liệu phải ngập để không bị mốc.',
    keywords: ['ngam chua', 'ngam giam', 'ngam muoi', 'pickle', 'ngam dua'],
    phases: ['Xếp nguyên liệu vào hũ', 'Rót nước ngâm nguội', 'Đậy kín, bảo quản mát'],
  },
  {
    id: 'ladle', label: 'Múc canh', verb: 'múc canh ra bát', scene: 'ladle', station: 'pot', tool: 'muôi, bát',
    instruction: 'Dùng muôi múc {dish} ({amount}) từ nồi ra bát, múc nhẹ để không làm nát nguyên liệu.',
    tip: 'Múc phần nước trước rồi mới xếp nguyên liệu lên trên; lau miệng bát trước khi dọn.',
    keywords: ['muc canh', 'muc', 'muc soup', 'chan canh', 'muc ra bat'],
    phases: ['Đặt bát sạch', 'Múc canh từ nồi', 'Rót ra bát, xếp nguyên liệu'],
  },
  {
    id: 'plate', label: 'Bày ra đĩa', verb: 'bày món ra đĩa', scene: 'plate', station: 'plate', tool: 'đĩa, thìa',
    instruction: 'Múc/bày {dish} ({amount}) ra đĩa hoặc tô sạch, rưới nước sốt/nước dùng nếu có rồi dùng nóng.',
    tip: 'Bày lượng vừa đủ ăn trong bữa để hạn chế thức ăn dư; lau sạch miệng đĩa trước khi mang ra bàn.',
    keywords: ['bay ra', 'trinh bay', 'don ra', 'xep ra', 'cho ra dia', 'ra dia'],
    phases: ['Chọn đĩa/tô sạch', 'Múc món ra từ từ', 'Trang trí, dùng nóng'],
  },
  {
    id: 'portion', label: 'Chia phần', verb: 'chia món thành phần', scene: 'portion', station: 'plate', tool: 'đĩa, thìa',
    instruction: 'Chia {dish} ({amount}) thành các phần đều nhau theo số người ăn, dùng thìa múc từng phần ra đĩa.',
    tip: 'Chia đều để mỗi phần đủ đạm và rau; phần chưa ăn nên cất ngăn mát sớm.',
    keywords: ['chia phan', 'chia khau phan', 'chia', 'chia ra', 'chia dia'],
    phases: ['Đặt các đĩa sạch', 'Múc đều từng phần', 'Kiểm tra khẩu phần'],
  },
  {
    id: 'serve', label: 'Dọn ăn', verb: 'dọn món ra bàn', scene: 'serve', station: 'plate', tool: 'đĩa, khăn',
    instruction: 'Bày {dish} ({amount}) ra bàn cùng dụng cụ ăn, kiểm tra nhiệt độ và mời cả nhà dùng bữa.',
    tip: 'Dọn món nóng trước, rau sống và nước chấm sau; giữ món nóng trong lồng bàn nếu chờ lâu.',
    keywords: ['don an', 'serve', 'mang ra', 'moi', 'don mon', 'thuong thuc', 'don com', 'ra ban'],
    phases: ['Bày món ra bàn', 'Chuẩn bị dụng cụ ăn', 'Kiểm tra nhiệt độ, mời dùng'],
  },
  {
    id: 'drain_oil', label: 'Vớt ra, thấm dầu', verb: 'vớt món ra thấm dầu', scene: 'drain_oil', station: 'pan', tool: 'vá, giấy thấm dầu',
    instruction: 'Vớt {dish} ({amount}) ra khỏi dầu, để lên giấy thấm dầu hoặc rổ cho ráo bớt mỡ trước khi bày.',
    tip: 'Vớt khi món vừa vàng; để trên giấy thấm dầu 1–2 phút để bớt dầu mà vẫn giòn.',
    keywords: ['vot ra thap dau', 'thap dau', 'thấm dầu', 'gan dau', 'chiet dau', 'drain oil'],
    phases: ['Vớt món khỏi dầu', 'Để lên giấy thấm dầu', 'Kiểm tra độ ráo'],
  },
  {
    id: 'keep_warm', label: 'Giữ ấm', verb: 'giữ ấm món ăn', scene: 'keep_warm', station: 'pot', tool: 'nồi, lồng bàn',
    instruction: 'Giữ {dish} ({amount}) trên lửa nhỏ hoặc trong lồng bàn ấm đến khi dọn ăn, thêm chút nước nếu cần.',
    tip: 'Không giữ nóng quá lâu làm món chín quá; đậy nắp để giữ hơi và tránh khô mặt.',
    keywords: ['giu am', 'u nong', 'giu nong', 'warm', 'giu am mon'],
    phases: ['Hạ lửa nhỏ', 'Đậy nắp/lồng bàn', 'Kiểm tra trước khi dọn'],
  },
  {
    id: 'clean', label: 'Lau dọn', verb: 'lau dọn khu bếp', scene: 'clean', station: 'counter', tool: 'khăn, nước rửa',
    instruction: 'Lau sạch mặt bàn, thớt và dụng cụ vừa dùng bằng khăn sạch; rửa tay trước khi tiếp tục chế biến.',
    tip: 'Dọn ngay khi nấu xong để tránh dầu mỡ khô bám; thay khăn ướt thường xuyên.',
    keywords: ['lau', 'don dep', 'rua bat', 'lau ban', 'clean'],
    phases: ['Gom dụng cụ bẩn', 'Lau mặt bàn', 'Rửa tay sạch'],
  },
  {
    id: 'cook_rice', label: 'Nấu cơm', verb: 'nấu cơm', scene: 'cook_rice', station: 'pot', tool: 'nồi cơm',
    instruction: 'Cho gạo đã vo và lượng nước vừa đủ vào nồi cơm, bật chế độ nấu và để cơm chín, ủ thêm 10 phút.',
    tip: 'Không mở nắp liên tục khi cơm đang nấu; dùng thìa xới nhẹ sau khi hết chế độ hâm.',
    keywords: ['nau com', 'com chin', 'dun com', 'cook rice', 'nau com dien'],
    phases: ['Cho gạo và nước', 'Bật nồi nấu', 'Ủ cơm sau khi chín'],
  },
  {
    id: 'deodorize', label: 'Khử mùi', verb: 'khử mùi nguyên liệu', scene: 'deodorize', station: 'pot', tool: 'nồi, gừng, muối',
    instruction: 'Chần {dish} ({amount}) với nước gừng, muối hoặc rượu trong 1–2 phút rồi rửa lại để khử mùi.',
    tip: 'Không chần quá lâu làm nguyên liệu mất ngọt; rửa lại bằng nước sạch sau khi khử mùi.',
    keywords: ['khu mui', 'khu mui thit', 'khu mui ca', 'khu mui', 'khu'],
    phases: ['Đun nước gừng/muối', 'Chần nhanh nguyên liệu', 'Rửa lại, để ráo'],
  },
  {
    id: 'refresh_herbs', label: 'Ngâm rau sống', verb: 'ngâm và làm sạch rau sống', scene: 'refresh_herbs', station: 'sink', tool: 'tô nước, muối',
    instruction: 'Ngâm {dish} ({amount}) trong nước muối loãng hoặc nước giấm khoảng 5–10 phút, sau đó xả lại thật sạch.',
    tip: 'Ngâm không thay thế việc rửa; xả từng lá dưới vòi nước sau khi ngâm để loại bỏ đất cát.',
    keywords: ['ngam rau song', 'rau song', 'ngam rau', 'lam sach rau song', 'refresh herbs'],
    phases: ['Pha nước muối/giấm loãng', 'Ngâm 5–10 phút', 'Xả lại, để ráo'],
  },
  {
    id: 'finish', label: 'Hoàn thiện', verb: 'hoàn thiện món ăn', scene: 'finish', station: 'plate', tool: 'thìa, rau thơm',
    instruction: 'Nêm lần cuối, rắc {dish} ({amount}) hoặc rau thơm lên mặt món, kiểm tra nhiệt độ và bày ra bàn.',
    tip: 'Nếm lần cuối trước khi dọn; chỉ trang trí ngay trước khi ăn để món giữ màu và mùi.',
    keywords: ['hoan thien', 'hoan chinh', 'nem lan cuoi', 'trang tri cuoi', 'finish'],
    phases: ['Nêm lần cuối', 'Rắc rau thơm', 'Kiểm tra và dọn ra bàn'],
  },
  {
    id: 'rinse', label: 'Xả lại', verb: 'xả lại nguyên liệu dưới nước sạch', scene: 'rinse', station: 'sink', tool: 'rổ, vòi nước',
    instruction: 'Xả lại {dish} ({amount}) dưới vòi nước sạch, đảo đều tay để trôi hết bụi bẩn và nước ngâm còn bám, rồi để ráo.',
    tip: 'Xả từng ít dưới nước chảy thay vì ngâm lại trong chậu nước đục; rổ thoát nước nhanh giúp rau không bị úng.',
    keywords: ['xa lai', 'xa sach', 'tra nuoc', 'rua lai', 'xả lại'],
    phases: ['Đặt nguyên liệu vào rổ', 'Xả dưới vòi nước chảy', 'Lắc nhẹ cho ráo'],
  },
  {
    id: 'scrub', label: 'Cọ rửa', verb: 'cọ rửa vỏ nguyên liệu', scene: 'scrub', station: 'sink', tool: 'bàn chải nhỏ, nước',
    instruction: 'Dùng bàn chải sạch cọ nhẹ bề mặt {dish} ({amount}) dưới vòi nước chảy để lấy hết đất cát bám trong vỏ.',
    tip: 'Chỉ cọ những loại vỏ ăn được như khoai tây, cà rốt, dưa leo; không dùng xà phòng rửa chén trên thực phẩm.',
    keywords: ['co rua', 'cha rua', 'co sach', 'chai rua', 'co bang ban chai'],
    phases: ['Làm ướt nguyên liệu', 'Cọ nhẹ bề mặt bằng bàn chải', 'Xả sạch lại'],
  },
  {
    id: 'halve', label: 'Cắt đôi', verb: 'cắt đôi nguyên liệu', scene: 'halve', station: 'board', tool: 'dao, thớt',
    instruction: 'Đặt {dish} ({amount}) nằm vững trên thớt, tay kia giữ chắc rồi cắt một đường chính giữa chia đôi nguyên liệu.',
    tip: 'Với cà chua hoặc nho, dùng dao răng cưa để không bị trượt; cắt mặt phẳng trước giúp các lát sau đứng vững.',
    keywords: ['cat doi', 'bo doi', 'cat lam hai', 'chia doi', 'cắt đôi'],
    phases: ['Giữ chắc nguyên liệu', 'Cắt chính giữa', 'Tách hai nửa ra'],
  },
  {
    id: 'wedge', label: 'Bổ múi cau', verb: 'bổ nguyên liệu thành múi', scene: 'wedge', station: 'board', tool: 'dao, thớt',
    instruction: 'Bổ đôi {dish} ({amount}), đặt mặt cắt xuống thớt rồi cắt chéo thành các múi đều nhau như múi cau.',
    tip: 'Cắt đều góc dao từ tâm ra vỏ để các múi cùng kích thước; hành tây bổ múi cau sẽ tách múi dễ hơn khi xào.',
    keywords: ['bo mui', 'cat mui cau', 'bo cau', 'cat mui', 'bổ múi'],
    phases: ['Bổ đôi nguyên liệu', 'Đặt mặt cắt xuống thớt', 'Cắt chéo thành múi đều'],
  },
  {
    id: 'baton', label: 'Cắt thanh', verb: 'cắt nguyên liệu thành thanh', scene: 'baton', station: 'board', tool: 'dao, thớt',
    instruction: 'Thái {dish} ({amount}) thành lát dày khoảng 1 cm, xếp chồng rồi cắt dọc thành các thanh que đều nhau.',
    tip: 'Cắt lát đều tay trước khi cắt thanh để các que cùng cỡ, chín đều khi xào hoặc chiên.',
    keywords: ['cat que', 'thai que', 'cat thanh', 'thai thanh', 'baton'],
    phases: ['Thái lát dày đều', 'Xếp các lát chồng đều', 'Cắt dọc thành thanh'],
  },
  {
    id: 'rings', label: 'Cắt khoanh', verb: 'cắt nguyên liệu thành khoanh', scene: 'rings', station: 'board', tool: 'dao, thớt',
    instruction: 'Đặt {dish} ({amount}) nằm ngang trên thớt, cắt vuông góc thành từng khoanh tròn dày đều khoảng 0,5–1 cm.',
    tip: 'Hành tây, ớt chuông nên cắt khoanh dày để giữ hình khi xào; cắt ngang thớ sẽ ra khoanh tròn đẹp.',
    keywords: ['cat khoanh', 'thai khoanh', 'cat vong', 'khoanh', 'cắt khoanh'],
    phases: ['Đặt nguyên liệu nằm ngang', 'Cắt vuông góc thành khoanh', 'Tách các khoanh ra'],
  },
  {
    id: 'diagonal', label: 'Thái xéo', verb: 'thái nguyên liệu chéo', scene: 'diagonal', station: 'board', tool: 'dao, thớt',
    instruction: 'Nghiêng dao một góc khoảng 45 độ so với {dish} ({amount}), thái thành các lát vát đều tay để tăng diện tích tiếp xúc.',
    tip: 'Thái xéo giúp rau củ nhanh chín và thấm gia vị hơn; giữ góc dao đều khi cắt từng lát.',
    keywords: ['thai xeo', 'cat xeo', 'thai vat', 'cat vat', 'thái xéo'],
    phases: ['Đặt nguyên liệu cố định', 'Nghiêng dao 45 độ', 'Thái lát vát đều'],
  },
  {
    id: 'zest', label: 'Bào vỏ thơm', verb: 'bào lớp vỏ thơm bên ngoài', scene: 'zest', station: 'board', tool: 'bàn bào, dao gọt',
    instruction: 'Bào lớp vỏ mỏng bên ngoài {dish} ({amount}) bằng bàn bào, chỉ lấy phần có màu, tránh phần cùi trắng bên trong.',
    tip: 'Bào vỏ khi trái còn tươi và khô ráo để tinh dầu thơm hơn; không bào sâu tới cùi trắng vì sẽ bị đắng.',
    keywords: ['bao vo', 'bao vo thom', 'gong vo', 'nai vo', 'zest'],
    phases: ['Rửa sạch, lau khô vỏ', 'Bào lớp vỏ mỏng', 'Gom phần vỏ thơm'],
  },
  {
    id: 'strain', label: 'Lọc qua rây', verb: 'lọc nguyên liệu qua rây', scene: 'strain', station: 'sink', tool: 'rây, bát',
    instruction: 'Đặt rây lên bát sạch rồi đổ từ từ {dish} ({amount}) qua rây, dùng thìa ấn nhẹ để lọc lấy nước trong và giữ lại bã.',
    tip: 'Lọc nước dùng qua rây lưới mịn nếu muốn trong; không ấn bã quá mạnh làm nước bị đục.',
    keywords: ['loc qua ray', 'loc nuoc dung', 'loc ray', 'loc nuoc', 'loc bo ba', 'strain'],
    phases: ['Đặt rây lên bát sạch', 'Đổ từ từ qua rây', 'Ấn nhẹ, lọc lấy nước trong'],
  },
  {
    id: 'sift', label: 'Rây khô', verb: 'rây khô nguyên liệu bột', scene: 'sift', station: 'bowl', tool: 'rây, bát',
    instruction: 'Cho {dish} ({amount}) vào rây và rây đều tay vào bát sạch, gõ nhẹ thành rây để loại bỏ vón cục trước khi trộn.',
    tip: 'Rây bột mì, bột năng hoặc đường bột trước khi trộn giúp hỗn hợp mịn, không bị vón; rây trực tiếp vào bát để tránh bụi bay.',
    keywords: ['ray bot', 'ray min', 'ray duong', 'ray bot mi', 'sift'],
    phases: ['Cho nguyên liệu vào rây', 'Rây đều tay vào bát', 'Gõ nhẹ thành rây'],
  },
  {
    id: 'dissolve', label: 'Hòa tan', verb: 'hòa tan gia vị vào chất lỏng', scene: 'dissolve', station: 'bowl', tool: 'thìa, cốc',
    instruction: 'Cho {dish} ({amount}) vào cốc cùng chút nước hoặc nước dùng, khuấy đều cho tan hết trước khi cho vào món.',
    tip: 'Pha bột năng hoặc đường với nước lạnh trước khi thêm vào nồi nóng để tránh vón cục.',
    keywords: ['hoa tan', 'pha tan', 'khuay tan', 'tan deu', 'dissolve'],
    phases: ['Cho nguyên liệu vào cốc', 'Thêm chất lỏng khuấy đều', 'Kiểm tra tan hết'],
  },
  {
    id: 'brush', label: 'Quét mặt', verb: 'quét sốt hoặc bơ lên bề mặt', scene: 'brush', station: 'pan', tool: 'cọ quét, chén sốt',
    instruction: 'Nhúng cọ vào {dish} ({amount}) rồi quét một lớp mỏng đều lên bề mặt nguyên liệu hoặc khuôn, không để chảy nhỏ giọt.',
    tip: 'Quét lớp mỏng nhiều lần sẽ đều hơn; với bánh ngọt nên quét ngay khi bánh còn ấm.',
    keywords: ['quet sot', 'quet bo', 'quet mat', 'quet deu', 'brush'],
    phases: ['Nhúng cọ vào sốt/bơ', 'Quét đều bề mặt', 'Phủ kín lớp mỏng'],
  },
  {
    id: 'batter', label: 'Nhúng bột ướt', verb: 'nhúng nguyên liệu vào bột ướt', scene: 'batter', station: 'bowl', tool: 'bát bột, đũa',
    instruction: 'Nhúng {dish} ({amount}) vào bát hỗn hợp bột ướt, trở đều để áo kín mặt rồi vớt ra cho bột thừa chảy bớt.',
    tip: 'Bột ướt nên đặc như sữa chua để bám đều; chiên ngay sau khi nhúng để vỏ giòn.',
    keywords: ['nhung bot', 'nhung bot uot', 'tam bot uot', 'ao bot uot', 'batter'],
    phases: ['Cho nguyên liệu vào bát bột', 'Trở đều cho bám kín', 'Vớt ra, để bớt bột'],
  },
  {
    id: 'scramble', label: 'Đảo trứng', verb: 'đảo trứng trong chảo', scene: 'scramble', station: 'pan', tool: 'chảo, thìa',
    instruction: 'Đánh tan {dish} ({amount}) rồi cho vào chảo dầu vừa, khuấy nhẹ tay đến khi trứng chín mềm thành từng cụm.',
    tip: 'Hạ lửa nhỏ khi đảo để trứng mềm mịn, không khô cứng; tắt bếp khi trứng còn hơi ướt vì trứng sẽ tiếp tục chín.',
    keywords: ['dao trung', 'danh trung chao', 'trung chao', 'khuay trung', 'scramble'],
    phases: ['Đánh tan trứng', 'Cho vào chảo dầu vừa', 'Khuấy nhẹ đến khi chín mềm'],
  },
  {
    id: 'porridge', label: 'Nấu cháo', verb: 'nấu cháo nhuyễn', scene: 'porridge', station: 'pot', tool: 'nồi, thìa',
    instruction: 'Cho {dish} ({amount}) và gạo đã vo vào nồi với nhiều nước, đun sôi rồi hạ lửa nhỏ, khuấy đều tay đến khi cháo mềm nhuyễn.',
    tip: 'KHUẤY đều tay khi cháo bắt đầu sánh để không bén đáy; thêm nước sôi dần để cháo không bị đặc quá.',
    keywords: ['nau chao', 'chao gao', 'nau chao gao', 'chao mem nhuyen', 'chao mem', 'chao nhu', 'chao dac', 'chao loang', 'chao thit', 'chao ga', 'chao ca', 'chao trai', 'chao', 'porridge'],
    phases: ['Cho gạo và nước vào nồi', 'Đun sôi rồi hạ lửa nhỏ', 'Khuấy đều đến khi cháo nhuyễn'],
  },
  {
    id: 'double_boil', label: 'Đun cách thủy', verb: 'đun nguyên liệu cách thủy', scene: 'double_boil', station: 'pot', tool: 'nồi chứa nước, tô chịu nhiệt',
    instruction: 'Đặt tô chứa {dish} ({amount}) lên miệng nồi nước đang sôi, đun cách thủy và khuấy đều đến khi nguyên liệu tan chảy hoặc chín mềm.',
    tip: 'Nước dưới nồi chỉ cần sôi lăn tăn, không chạm đáy tô; dùng găng tay khô khi lấy tô nóng ra.',
    keywords: ['dun cach thuy', 'chung cach thuy', 'noi doi', 'double boil', 'cach thuy'],
    phases: ['Đun nước dưới nồi sôi nhẹ', 'Đặt tô nguyên liệu lên miệng', 'Khuấy đều đến khi tan chảy'],
  },
  {
    id: 'pressure_cook', label: 'Nấu áp suất', verb: 'nấu bằng nồi áp suất', scene: 'pressure_cook', station: 'pot', tool: 'nồi áp suất, nắp van',
    instruction: 'Cho {dish} ({amount}) và lượng nước theo công thức vào nồi áp suất, khóa nắp van kín rồi nấu đến khi van xả hết mới mở nắp.',
    tip: 'Không mở nắp khi van còn áp suất; không cho quá đầy nồi (tối đa 2/3 dung tích) vì thực phẩm sẽ trào khi sôi.',
    keywords: ['nau ap suat', 'ham ap suat', 'noi ap suat', 'ap suat', 'pressure cook'],
    phases: ['Cho nguyên liệu và nước vào nồi', 'Khóa nắp, đun đến khi van nổi', 'Hạ lửa, xả áp suất rồi mở nắp'],
  },
  {
    id: 'air_fry', label: 'Chiên không dầu', verb: 'chiên bằng nồi chiên không dầu', scene: 'air_fry', station: 'grill', tool: 'nồi chiên không dầu, kẹp',
    instruction: 'Xếp {dish} ({amount}) thành một lớp trong giỏ nồi chiên không dầu, phết chút dầu mỏng và lắc giỏ giữa chừng để chín đều.',
    tip: 'Không xếp quá đầy giỏ để không khí nóng lưu thông; thời gian và nhiệt độ theo hướng dẫn của nồi.',
    keywords: ['chien khong dau', 'noi chien khong dau', 'air fryer', 'air fry', 'chien khong khi'],
    phases: ['Xếp nguyên liệu vào giỏ', 'Đặt chế độ chiên không dầu', 'Lắc giỏ giữa chừng'],
  },
  {
    id: 'microwave', label: 'Hâm vi sóng', verb: 'hâm nóng bằng lò vi sóng', scene: 'microwave', station: 'oven', tool: 'lò vi sóng, hộp chịu nhiệt',
    instruction: 'Cho {dish} ({amount}) vào hộp dùng được cho lò vi sóng, đậy hờ nắp và hâm theo từng phút, khuấy đều giữa chừng.',
    tip: 'Không dùng hộp kim loại trong lò vi sóng; đậy hờ để hơi nước thoát và luôn khuấy đều vì vi sóng làm nóng không đều.',
    keywords: ['vi song', 'lo vi song', 'ham vi song', 'quay vi song', 'microwave'],
    phases: ['Cho món vào hộp chịu nhiệt', 'Đậy hờ, chọn thời gian', 'Khuấy đều giữa chừng'],
  },
  {
    id: 'pack', label: 'Đóng hộp', verb: 'đóng món vào hộp sạch', scene: 'pack', station: 'plate', tool: 'hộp sạch, thìa',
    instruction: 'Múc {dish} ({amount}) vào hộp sạch, chia phần vừa ăn, để nguội bớt rồi đậy kín nắp và ghi ngày trước khi cất tủ mát.',
    tip: 'Chỉ đậy kín khi món đã bớt hơi nóng để hơi nước không đọng làm món nhanh hỏng; bảo quản ngăn mát dưới 2 giờ sau khi nấu.',
    keywords: ['dong hop', 'cat hop', 'cho vao hop', 'dong goi', 'pack'],
    phases: ['Múc món vào hộp sạch', 'Để nguội bớt', 'Đậy kín nắp, ghi ngày'],
  },
  {
    id: 'remove_shell', label: 'Bóc vỏ tôm cua', verb: 'bóc vỏ và lấy thịt', scene: 'remove_shell', station: 'sink', tool: 'tay, dao nhỏ',
    instruction: 'Bóc vỏ cứng bên ngoài của {dish} ({amount}) từ phần đầu hoặc chân, lấy hết phần chỉ đen và giữ lại phần thịt nguyên vẹn.',
    tip: 'Ướp lạnh nguyên liệu 10 phút trước khi bóc sẽ dễ tách vỏ hơn; rửa tay sạch sau khi tiếp xúc hải sản sống.',
    keywords: ['boc vo tom', 'lat vo tom', 'boc vo cua', 'boc vo hai san', 'remove shell'],
    phases: ['Bóc vỏ cứng bên ngoài', 'Lấy chỉ đen, phần dơ', 'Rửa sạch, giữ thịt nguyên'],
  },
  {
    id: 'chill', label: 'Làm lạnh', verb: 'làm lạnh nguyên liệu', scene: 'chill', station: 'counter', tool: 'tủ mát, khay',
    instruction: 'Cho {dish} ({amount}) vào hộp kín hoặc khay sạch, để nguội bớt rồi cất vào ngăn mát cho lạnh đều trước khi dùng tiếp.',
    tip: 'Không cho thức ăn còn nóng vào tủ ngay vì làm nhiệt độ tủ tăng, ảnh hưởng cả các món khác.',
    keywords: ['lam lanh', 'u mat', 'lam nguoi nhanh', 'ngam nuoc da', 'chill'],
    phases: ['Chuyển món ra hộp/khay', 'Để nguội bớt', 'Cất ngăn mát cho lạnh đều'],
  },
  {
    id: 'freeze', label: 'Cấp đông', verb: 'cấp đông nguyên liệu', scene: 'freeze', station: 'counter', tool: 'túi hút chân không, hộp kín',
    instruction: 'Chia {dish} ({amount}) thành phần vừa dùng, cho vào hộp kín hoặc túi ép hết không khí, dán nhãn ngày rồi để ngăn đá.',
    tip: 'Thực phẩm nên còn tươi và để ráo nước trước khi cấp đông; rã đông trong ngăn mát và không cấp đông lại lần nữa.',
    keywords: ['dong lanh', 'cap dong', 'dong da', 'freezer', 'freeze'],
    phases: ['Chia phần vừa dùng', 'Ép hết không khí, đậy kín', 'Dán nhãn, cất ngăn đá'],
  },
  {
    id: 'weigh', label: 'Cân nguyên liệu', verb: 'cân đủ lượng nguyên liệu', scene: 'weigh', station: 'counter', tool: 'cân điện tử, bát',
    instruction: 'Đặt bát lên cân, bấm về 0 rồi thêm {dish} ({amount}) đến khi đủ lượng công thức, ghi lại nếu cần chia phần.',
    tip: 'Đặt cân trên mặt phẳng và tránh rung; đong nguyên liệu khô bằng cân chính xác hơn dùng cốc ước lượng.',
    keywords: ['can nguyen lieu', 'can du', 'can trong luong', 'can thuc pham', 'cân nguyên liệu'],
    phases: ['Đặt bát lên cân, về 0', 'Thêm nguyên liệu từ từ', 'Đạt đủ lượng thì dừng'],
  },
  {
    id: 'juice', label: 'Vắt nước cốt', verb: 'vắt lấy nước cốt', scene: 'juice', station: 'bowl', tool: 'dụng cụ vắt, bát',
    instruction: 'Cắt đôi {dish} ({amount}), áp mặt cắt vào dụng cụ vắt và xoay đều tay để lấy hết nước cốt, lọc bỏ hạt nếu có.',
    tip: 'Lăn trái cây trên mặt bàn trước khi vắt giúp ra nhiều nước hơn; không vắt quá sâu vào phần cùi trắng để nước không bị đắng.',
    keywords: ['vat nuoc cot', 'nuoc cot', 'ep nuoc', 'ep trai cay', 'ep cam', 'ep chanh', 'juice'],
    phases: ['Cắt đôi trái cây', 'Áp vào dụng cụ vắt, xoay đều', 'Lọc hạt, lấy nước cốt'],
  },
];

function buildPhases(spec: ActionSpec): ActionPhase[] {
  const labels = spec.phases?.length ? spec.phases : ['Chuẩn bị', 'Thực hiện', 'Hoàn tất'];
  return labels.map((label, i) => ({ at: i === 0 ? 0 : Number((i / labels.length).toFixed(2)), label }));
}

function buildDef(spec: ActionSpec): CookingActionDef {
  return {
    id: spec.id,
    label: spec.label,
    verb: spec.verb,
    scene: spec.scene,
    station: spec.station,
    tool: spec.tool,
    frameCount: spec.frameCount ?? 8,
    loopSec: spec.loopSec ?? 2.4,
    phases: buildPhases(spec),
    instruction: spec.instruction,
    tip: spec.tip,
    keywords: spec.keywords.map((k) => normalizeVi(k)),
  };
}

export const COOKING_ACTIONS = Object.fromEntries(SPECS.map((spec) => [spec.id, buildDef(spec)])) as Record<CookingActionId, CookingActionDef>;
export const COOKING_ACTION_LIST: CookingActionDef[] = COOKING_ACTION_IDS.map((id) => COOKING_ACTIONS[id]);
export const COOKING_ACTION_COUNT = COOKING_ACTION_LIST.length;

/** Từ điển nhận diện: từ khóa càng dài/càng nhiều từ thì điểm càng cao. */
const DETECT_INDEX: { id: CookingActionId; keyword: string; score: number }[] = COOKING_ACTION_LIST.flatMap((def) =>
  def.keywords.map((raw) => normalizeVi(raw))
    .filter((keyword) => keyword.length > 0)
    .map((keyword) => ({ id: def.id, keyword, score: keyword.split(' ').length * 100 + keyword.length })),
).sort((a, b) => b.score - a.score);

function hasPhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

function detectStrict(step: string): CookingActionId | null {
  const text = normalizeVi(step);
  if (!text) return null;
  for (const entry of DETECT_INDEX) {
    if (hasPhrase(text, entry.keyword)) return entry.id;
  }
  return null;
}

/** Chọn thao tác từ câu tiếng Việt; mặc định là bước chuẩn bị. */
export function detectCookingAction(step: string): CookingActionId {
  return detectStrict(step) ?? 'prep';
}

/** Tên nguyên liệu viết thường khi đứng giữa câu hướng dẫn. */
function inlineName(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toLowerCase() + trimmed.slice(1) : trimmed;
}

/** Câu hướng dẫn động cho một thao tác với danh sách nguyên liệu đã chọn. */
export function actionInstruction(def: CookingActionDef, ingredients: IngredientCue[]): string {
  const names = ingredients.map((ingredient) => inlineName(ingredient.name)).join(', ');
  const amount = ingredients[0]?.amount?.trim();
  return def.instruction
    .replaceAll('{dish}', inlineName(ingredients[0]?.name ?? 'nguyên liệu'))
    .replaceAll('{all}', names || 'các nguyên liệu của bước này')
    .replaceAll('{amount}', amount || 'lượng theo công thức')
    .replace(/\s+\(\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+\./g, '.')
    .trim();
}

export interface IngredientCue {
  name: string;
  amount: string;
  foodId?: string;
  palette: PaletteColor;
}

export interface CookingStep {
  index: number;
  original: string;
  /** `null` khi bước gốc mô tả thao tác không nên minh họa (ví dụ rửa thịt sống). */
  action: CookingActionId | null;
  title: string;
  instruction: string;
  tip: string;
  primary?: IngredientCue;
  ingredients: IngredientCue[];
  def: CookingActionDef;
  synthesized: boolean;
  /** Ghi chú an toàn thay cho hoạt cảnh nếu thao tác gốc không phù hợp để minh họa. */
  safety?: string;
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

function cuesFor(names: string[], all: CoachIngredientInput[]): IngredientCue[] {
  return names.map((name) => {
    const found = all.find((item) => item.name === name) ?? all.find((item) => normalizeVi(item.name) === normalizeVi(name));
    const display = found?.name ?? name;
    return { name: display, amount: found?.amount?.trim() ?? '', foodId: found?.foodId, palette: ingredientPalette(display) };
  });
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

function findMentioned(step: string, ingredients: CoachIngredientInput[]): CoachIngredientInput[] {
  const text = normalizeVi(step);
  const withMatched = ingredients.filter((item) => {
    const key = normalizeVi(item.name);
    return key.length >= 2 && text.includes(key);
  });
  if (withMatched.length) return uniqueIngredients(withMatched, 4);
  const words = text.split(' ').filter((w) => w.length >= 3);
  return uniqueIngredients(
    ingredients.filter((item) => {
      const key = normalizeVi(item.name);
      return key.length >= 3 && words.some((w) => key === w || key.endsWith(` ${w}`) || key.startsWith(`${w} `));
    }),
    4,
  );
}

function isSeasoningIngredient(item: CoachIngredientInput): boolean {
  const key = ` ${normalizeVi(item.name)} `;
  return SEASONING_WORDS.some((word) => key.includes(` ${normalizeVi(word)} `));
}

function buildInstruction(def: CookingActionDef, selected: CoachIngredientInput[], all: CoachIngredientInput[]): string {
  const primary = selected[0];
  const allNames = uniqueIngredients(all, 4).map((i) => inlineName(i.name)).join(', ') || 'các nguyên liệu';
  const dish = inlineName(primary?.name ?? (all.length === 1 ? all[0].name : 'nguyên liệu'));
  const amount = primary?.amount?.trim() || (all.length === 1 ? all[0].amount?.trim() ?? '' : '');
  return def.instruction
    .replaceAll('{dish}', dish)
    .replaceAll('{all}', allNames)
    .replaceAll('{amount}', amount || 'lượng theo công thức')
    .replace(/\s+\(\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+\./g, '.')
    .trim();
}

const WASH_ACTIONS: readonly CookingActionId[] = ['wash', 'wash_rice', 'rinse', 'scrub', 'soak', 'refresh_herbs', 'squeeze', 'remove_shell'];
const RAW_MEAT = /\b(thit|ga|vit|heo|bo cau|hai san)\b/;

/** Không minh họa thao tác rửa thịt/gia cầm sống: nước bắn sẽ lan vi khuẩn ra bồn rửa. */
function unsafeRawWash(action: CookingActionId, original: string): boolean {
  if (!WASH_ACTIONS.includes(action) || action === 'remove_shell') return false;
  const text = normalizeVi(original);
  return RAW_MEAT.test(text) || (/\b(song|tuoi)\b/.test(text) && /\b(tom|cua|muc|ca)\b/.test(text));
}

/** Sinh kịch bản từng bước: câu công thức → thao tác + nguyên liệu + hướng dẫn động. */
export function buildCookingScript(input: CookingScriptInput): CookingStep[] {
  const ingredients = input.ingredients.filter((item) => item.name.trim());
  const rawSteps = (input.steps ?? []).map((s) => s.trim()).filter(Boolean);
  const expanded = rawSteps.flatMap((text) => {
    const clauses = text.split(/;\s*|,?\s+(?:rồi|sau đó)\s+/iu).map((clause) => clause.trim()).filter(Boolean);
    return clauses.length > 1 && clauses.every((clause) => detectStrict(clause)) ? clauses : [text];
  });
  const parts: { original: string; synthesized: boolean }[] = expanded.length
    ? expanded.map((original) => ({ original, synthesized: false }))
    : [
        { original: `Sơ chế ${ingredients.slice(0, 2).map((i) => i.name).join(' và ') || 'nguyên liệu'}.`, synthesized: true },
        { original: ingredients.length ? `Nấu chín ${input.name} với ${ingredients.slice(0, 2).map((i) => i.name).join(', ')}.` : `Nấu ${input.name}.`, synthesized: true },
        { original: `Nêm nếm vừa ăn rồi bày ${input.name} ra đĩa.`, synthesized: true },
      ];

  return parts.map(({ original, synthesized }, index) => {
    const detected = detectCookingAction(original);
    const def = COOKING_ACTIONS[detected];
    const mentioned = findMentioned(original, ingredients);
    let selected: CoachIngredientInput[] = mentioned;
    if (detected === 'season' || detected === 'adjust_seasoning') {
      const seasonings = ingredients.filter(isSeasoningIngredient);
      selected = uniqueIngredients([...mentioned, ...seasonings], 3);
      if (!selected.length) selected = uniqueIngredients(ingredients, 2);
    } else if (!selected.length) {
      const nonSeasoning = ingredients.filter((item) => !isSeasoningIngredient(item));
      const fallback = nonSeasoning.length ? nonSeasoning : ingredients;
      const limit = ['marinate', 'boil', 'simmer', 'prep', 'steam', 'measure', 'heat', 'stew', 'soup', 'braise', 'cook_rice', 'wash_rice', 'porridge', 'pressure_cook', 'double_boil'].includes(detected) ? 3 : 1;
      selected = uniqueIngredients(fallback, limit);
    }
    const cues = cuesFor(selected.map((i) => i.name), ingredients);
    const primary = cues[0];
    const unsafe = unsafeRawWash(detected, original);
    const title = unsafe
      ? `Không rửa thực phẩm sống`
      : primary ? `${def.label} · ${primary.name}` : def.label;
    const safety = unsafe
      ? 'Không rửa thịt, gia cầm hoặc hải sản sống trực tiếp dưới vòi nước: vi khuẩn có thể bắn ra xung quanh. Hãy nấu chín kỹ đến nhiệt độ an toàn; rửa tay và dụng cụ sau khi tiếp xúc.'
      : undefined;
    return {
      index,
      original,
      action: unsafe ? null : detected,
      title,
      instruction: unsafe ? safety! : buildInstruction(def, selected, ingredients),
      tip: unsafe ? 'Dùng nhiệt kế thực phẩm để kiểm tra phần dày nhất; thịt gia cầm cần chín tới 74°C.' : def.tip,
      primary,
      ingredients: cues,
      def,
      synthesized,
      safety,
    };
  });
}

export function totalCookingSeconds(steps: CookingStep[]): number {
  return steps.reduce((sum, s) => sum + s.def.loopSec, 0);
}

/** Nhãn pha hiện tại theo khung hình (dùng cho dòng trạng thái dưới hoạt cảnh). */
export function currentPhaseLabel(step: Pick<CookingStep, 'def'>, frame: number): string {
  const f = ((frame % step.def.frameCount) + step.def.frameCount) % step.def.frameCount;
  const t = f / step.def.frameCount;
  let label = step.def.phases[0]?.label ?? '';
  for (const phase of step.def.phases) {
    if (t + 1e-9 >= phase.at) label = phase.label;
  }
  return label;
}
