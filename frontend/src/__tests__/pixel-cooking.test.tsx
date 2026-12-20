import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  actionInstruction, buildCookingScript, COOKING_ACTION_COUNT, COOKING_ACTIONS, COOKING_ACTION_LIST,
  currentPhaseLabel, detectCookingAction,
} from '@/features/cooking/actions';
import { CookingCoach } from '@/features/cooking/CookingCoach';
import { ingredientKind, ingredientPalette } from '@/features/cooking/ingredients';
import { buildCookingScene, detailedLeafyCut, SCENE_HEIGHT, SCENE_WIDTH } from '@/features/cooking/scene';

const recipe = {
  name: 'Rau củ xào',
  steps: ['Thái hạt lựu cà rốt; rồi xào trên lửa vừa.', 'Thử món trước khi mang ra bàn.'],
  ingredients: [{ name: 'Cà rốt', amount: '150 g' }, { name: 'Cà chua', amount: '100 g' }],
};

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } };

it('has 126 valid clips with bounded geometry and moving frames', () => {
  const actions = Object.values(COOKING_ACTIONS);
  expect(COOKING_ACTION_COUNT).toBe(126);
  expect(COOKING_ACTION_LIST).toHaveLength(126);
  expect(actions).toHaveLength(126);
  expect(new Set(actions.map((action) => action.id)).size).toBe(126);
  const clips = new Set<string>();
  for (const action of actions) {
    const frames = Array.from({ length: action.frameCount }, (_, frame) => buildCookingScene(action.id, frame));
    clips.add(JSON.stringify(frames));
    expect(new Set(frames.map((frame) => JSON.stringify(frame.runs))).size).toBeGreaterThan(1);
    for (const { runs } of frames) {
      expect(runs.length).toBeGreaterThan(50);
      expect(runs.every(({ x, y, w, h }) => x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= SCENE_WIDTH && y + h <= SCENE_HEIGHT)).toBe(true);
    }
  }
  expect(clips.size).toBe(126);
});

it('detects specific Vietnamese actions and keeps original text and source quantities', () => {
  expect(detectCookingAction('Tắt bếp')).toBe('turn_off');
  expect(detectCookingAction('Bật bếp lửa vừa')).toBe('heat');
  expect(detectCookingAction('Thái hạt lựu cà rốt')).toBe('dice');
  expect(detectCookingAction('Rắc tiêu vào chảo')).toBe('sprinkle');
  expect(detectCookingAction('Vo gạo 2 lần.')).toBe('wash_rice');
  expect(detectCookingAction('Bào vỏ chanh.')).toBe('zest');
  expect(detectCookingAction('Nấu áp suất thịt heo.')).toBe('pressure_cook');
  expect(detectCookingAction('Đun cách thủy sô cô la.')).toBe('double_boil');
  expect(detectCookingAction('Hâm lại cơm bằng lò vi sóng.')).toBe('microwave');
  expect(detectCookingAction('Để thịt nghỉ 5 phút.')).toBe('rest');
  expect(detectCookingAction('Khuấy đều tay đến khi cháo mềm nhuyễn.')).toBe('porridge');
  expect(detectCookingAction('Nướng thịt ba chỉ.')).toBe('roast');
  expect(detectCookingAction('Nướng bánh mì cho giòn.')).toBe('toast');
  expect(detectCookingAction('Vắt nước cốt chanh.')).toBe('juice');
  expect(detectCookingAction('Rửa bát')).toBe('clean');
  expect(detectCookingAction('Thao tác lạ không có trong từ điển')).toBe('prep');

  const steps = buildCookingScript({ ...recipe, steps: ['Thái hạt lựu cà rốt; xào trên lửa vừa.', recipe.steps[1]] });
  expect(steps.map((step) => step.action)).toEqual(['dice', 'stir', 'taste']);
  expect(steps[0].ingredients).toEqual([expect.objectContaining({ name: 'Cà rốt', amount: '150 g' })]);
  expect(steps[1].original).toBe('xào trên lửa vừa.');
  expect(steps[1].ingredients).toEqual([expect.objectContaining({ name: 'Cà rốt', amount: '150 g' })]);
  expect(actionInstruction(COOKING_ACTIONS.dice, steps[0].ingredients)).toContain('cà rốt');
  expect(actionInstruction(COOKING_ACTIONS.dice, steps[0].ingredients)).toContain('150 g');
  expect(actionInstruction(COOKING_ACTIONS.dice, [])).not.toContain('{');
  expect(actionInstruction(COOKING_ACTIONS.dice, [])).not.toContain('()');
  expect(detectCookingAction('Cắt rau cải.')).toBe('chop');
  expect(detectCookingAction('Thái hạt lựu cà rốt')).toBe('dice');
  expect(steps[0].title).toBe('Thái hạt lựu · Cà rốt');
});

it('synthesizes three steps when a recipe has none and blocks raw meat washing', () => {
  const synthesized = buildCookingScript({ ...recipe, steps: [] });
  expect(synthesized.map((step) => step.action)).toEqual(['prep', 'boil', 'plate']);
  expect(synthesized.every((step) => step.synthesized)).toBe(true);
  expect(synthesized[0].original).toContain('Cà rốt và Cà chua');

  const rawWash = buildCookingScript({ ...recipe, steps: ['Rửa sạch thịt gà sống.'] });
  expect(rawWash[0].action).toBeNull();
  expect(rawWash[0].title).toBe('Không rửa thực phẩm sống');
  expect(rawWash[0].safety).toContain('Không rửa thịt');
  expect(rawWash[0].instruction).toBe(rawWash[0].safety);
  expect(buildCookingScript({ ...recipe, steps: ['Rửa sạch cà chua.'] })[0].action).toBe('wash');
});

it('computes a phase label per frame and clamps the loop', () => {
  const def = COOKING_ACTIONS.dice;
  expect(currentPhaseLabel({ def }, 0)).toBe(def.phases[0].label);
  expect(currentPhaseLabel({ def }, def.frameCount - 1)).toBe(def.phases[def.phases.length - 1].label);
  expect(currentPhaseLabel({ def }, def.frameCount)).toBe(currentPhaseLabel({ def }, 0));
});

it('reuses the cutting motion with another ingredient and differentiates similar scenes', () => {
  const frame = (name: string) => buildCookingScene('dice', 3, ingredientPalette(name), ingredientKind(name)).runs;
  expect(frame('Cà rốt')).not.toEqual(frame('Cà chua'));
  expect(buildCookingScene('turn_off', 5).runs).not.toEqual(buildCookingScene('heat', 5).runs);
  const first = (id: Parameters<typeof buildCookingScene>[0]) => buildCookingScene(id, 0).runs;
  expect(first('blanch')).not.toEqual(first('boil'));
  expect(first('season')).not.toEqual(first('adjust_seasoning'));
  expect(first('braise')).not.toEqual(first('stew'));
  expect(first('stir')).not.toEqual(first('fry'));
  expect(first('flip')).not.toEqual(first('toss_pan'));
});

it('opens the matching recipe clip without exposing the action catalogue', async () => {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CookingCoach recipe={{ ...recipe, steps: ['Thái hạt lựu cà rốt.', 'Thưởng thức.'] }} />
    </SafeAreaProvider>,
  );
  await fireEvent.press(screen.getByText('Xem hướng dẫn nấu bằng hình'));
  expect(screen.getByText('Bước 1 / 2')).toBeTruthy();
  expect(screen.queryByText('Khung tiếp')).toBeNull();
  expect(screen.queryByText('Phát minh họa')).toBeNull();
  expect(screen.queryByText('Bước tiếp')).toBeNull();
  expect(screen.getByText('Thưởng thức.')).toBeTruthy();
  expect(screen.queryByText(/Thư viện/)).toBeNull();
  expect(screen.queryByLabelText('Tìm thao tác')).toBeNull();
});

it('uses the detailed cut timeline for either leafy vegetable', () => {
  const mustard = detailedLeafyCut('chop', 'Rau cải');
  const spinach = detailedLeafyCut('chop', 'Rau muống');
  const a = buildCookingScene('chop', 4, undefined, undefined, mustard);
  const b = buildCookingScene('chop', 4, undefined, undefined, spinach);
  expect(a).toMatchObject({ width: 128, height: 128 });
  expect(a.runs).not.toEqual(b.runs);
  const blade = (scene: typeof a) => scene.runs.filter(({ color }) => color === '#F7F8DF');
  expect(blade(a)).toEqual(blade(b));
  expect(blade(a)).not.toEqual(blade(buildCookingScene('chop', 0, undefined, undefined, spinach)));
});

it('shows a safety note instead of a scene for unsafe raw meat washing', async () => {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CookingCoach recipe={{ ...recipe, steps: ['Rửa sạch thịt gà sống.'] }} initiallyOpen />
    </SafeAreaProvider>,
  );
  expect(screen.getByText('Lưu ý an toàn')).toBeTruthy();
  expect(screen.queryByText('Khung tiếp')).toBeNull();
});
