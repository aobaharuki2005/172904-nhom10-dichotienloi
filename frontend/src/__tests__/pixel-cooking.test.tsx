import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { actionInstruction, buildCookingScript, COOKING_ACTIONS, detectCookingAction } from '@/features/cooking/actions';
import { CookingCoach } from '@/features/cooking/CookingCoach';
import { ingredientKind, ingredientPalette } from '@/features/cooking/ingredients';
import { buildCookingScene } from '@/features/cooking/scene';

const recipe = {
  name: 'Rau củ xào',
  steps: ['Thái hạt lựu cà rốt; rồi xào trên lửa vừa.', 'Thử món trước khi mang ra bàn.'],
  ingredients: [{ name: 'Cà rốt', amount: '150 g' }, { name: 'Cà chua', amount: '100 g' }],
};

it('has 100 valid clips with bounded geometry and moving frames', () => {
  const actions = Object.values(COOKING_ACTIONS);
  expect(actions).toHaveLength(100);
  expect(new Set(actions.map((action) => action.id)).size).toBe(100);
  const clips = new Set<string>();
  for (const action of actions) {
    const frames = Array.from({ length: action.frameCount }, (_, frame) => buildCookingScene(action.id, frame));
    clips.add(JSON.stringify(frames));
    expect(new Set(frames.map((frame) => JSON.stringify(frame.runs))).size).toBeGreaterThan(1);
    for (const { width, height, runs } of frames) {
      expect(runs.length).toBeGreaterThan(50);
      expect(runs.every(({ x, y, w, h }) => x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height)).toBe(true);
    }
  }
  expect(clips.size).toBe(100);
});

it('detects specific Vietnamese actions and keeps original text and source quantities', () => {
  expect(detectCookingAction('Tắt bếp')).toBe('turn-off');
  expect(detectCookingAction('Bật bếp lửa vừa')).toBe('medium-heat');
  expect(detectCookingAction('Bật bếp ở mức lửa nhỏ rồi xào.')).toBe('low-heat');
  expect(detectCookingAction('Không mở nắp.')).toBeNull();
  expect(detectCookingAction('Cá đã rửa sạch.')).toBeNull();
  expect(detectCookingAction('Tiếp theo, đun sôi nước.')).toBe('boil');
  expect(detectCookingAction('Thái hạt lựu cà rốt')).toBe('dice');
  expect(detectCookingAction('Rắc tiêu vào chảo')).toBe('sprinkle');
  const steps = buildCookingScript({ ...recipe, steps: ['Thái hạt lựu cà rốt; xào trên lửa vừa.', recipe.steps[1]] });
  expect(steps.map((step) => step.action)).toEqual(['dice', 'stir', null]);
  expect(steps[0].ingredients).toEqual([expect.objectContaining({ name: 'Cà rốt', amount: '150 g' })]);
  expect(steps.map((step) => step.sourceIndex)).toEqual([0, 0, 1]);
  const compound = buildCookingScript({ ...recipe, steps: ['Xào cà chua, cà rốt trong 2,5 phút; tắt bếp.'] });
  expect(compound[0].original).toBe('Xào cà chua, cà rốt trong 2,5 phút');
  expect(compound[0].ingredients.map(({ name }) => name)).toEqual(['Cà chua', 'Cà rốt']);
  expect(steps[1].original).toBe('xào trên lửa vừa.');
  expect(steps[1].ingredients).toEqual([]);
  expect(actionInstruction(COOKING_ACTIONS.dice, steps[0].ingredients)).toContain('Cà rốt');
  expect(buildCookingScript({ ...recipe, steps: [] })).toEqual([]);
  expect(buildCookingScript({ ...recipe, steps: ['Rửa sạch thịt gà sống.'] })[0].action).toBeNull();
});

it('reuses the cutting motion with another ingredient and differentiates heat levels', () => {
  const frame = (name: string) => buildCookingScene('dice', 3, ingredientPalette(name), ingredientKind(name)).runs;
  expect(frame('Cà rốt')).not.toEqual(frame('Cà chua'));
  const stoveLevels = (frame: number) => (['turn-off', 'low-heat', 'medium-heat', 'high-heat'] as const)
    .map((action) => buildCookingScene(action, frame).runs.filter(({ color }) => color === '#75D7E8')
      .reduce((area, { w, h }) => area + w * h, 0));
  expect(stoveLevels(0)).toEqual([28, 0, 0, 0]);
  expect(stoveLevels(5)).toEqual([0, 12, 28, 44]);
  const salt = buildCookingScene('sprinkle', 4, ingredientPalette('Muối'));
  const pepper = buildCookingScene('sprinkle', 4, ingredientPalette('Tiêu'));
  const withoutGrains = (scene: typeof salt, name: string) => {
    const { main, light } = ingredientPalette(name);
    return scene.runs.filter(({ color }) => color !== main && color !== light);
  };
  expect(salt.runs).not.toEqual(pepper.runs);
  expect(withoutGrains(salt, 'Muối')).toEqual(withoutGrains(pepper, 'Tiêu'));
});

it('opens the matching clip directly and advances frames and recipe steps', async () => {
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } }}>
      <CookingCoach recipe={{ ...recipe, steps: ['Thái hạt lựu cà rốt.', 'Thưởng thức.'] }} />
    </SafeAreaProvider>,
  );
  await fireEvent.press(screen.getByText('Xem hướng dẫn nấu bằng hình'));
  expect(screen.getByText('Bước 1 / 2')).toBeTruthy();
  await fireEvent.press(screen.getByText('Khung tiếp'));
  expect(screen.getByText(/2\/8/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Bước tiếp'));
  expect(screen.getByText('Thưởng thức.')).toBeTruthy();
  expect(screen.queryByText('Khung tiếp')).toBeNull();
  expect(screen.queryByText(/Thư viện/)).toBeNull();
});

it('uses the same cut timeline and different layered vegetables for the two recipes', () => {
  const inputs = ['Rau cải', 'Rau muống'];
  const clips = inputs.map((name) => {
    const [step] = buildCookingScript({ name, steps: [`Cắt ${name}.`], ingredients: [{ name }] });
    expect(step.action).toBe('chop');
    return Array.from({ length: 8 }, (_, frame) => buildCookingScene('chop', frame, ingredientPalette(name), ingredientKind(name)));
  });
  const [withoutCatalog] = buildCookingScript({ name: 'Canh', steps: ['Cắt rau muống.'], ingredients: [] });
  expect(withoutCatalog.ingredients).toEqual([expect.objectContaining({ name: 'Rau muống', amount: '' })]);
  expect(clips[0][0]).toMatchObject({ width: 96, height: 60 });
  expect(clips[0][0].runs).not.toEqual(clips[1][0].runs);
  const blade = (scene: ReturnType<typeof buildCookingScene>) => scene.runs.filter(({ color }) => color === '#F3F9DD');
  expect(clips[0].map(blade)).toEqual(clips[1].map(blade));
  expect(new Set(clips[0].map((scene) => JSON.stringify(blade(scene)))).size).toBeGreaterThan(4);
});
