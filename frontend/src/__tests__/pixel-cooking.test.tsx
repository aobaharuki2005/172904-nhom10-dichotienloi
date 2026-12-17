import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { actionInstruction, buildCookingScript, COOKING_ACTIONS, detectCookingAction } from '@/features/cooking/actions';
import { CookingCoach } from '@/features/cooking/CookingCoach';
import { ingredientKind, ingredientPalette } from '@/features/cooking/ingredients';
import { buildCookingScene, SCENE_HEIGHT, SCENE_WIDTH } from '@/features/cooking/scene';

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
    for (const { runs } of frames) {
      expect(runs.length).toBeGreaterThan(50);
      expect(runs.every(({ x, y, w, h }) => x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= SCENE_WIDTH && y + h <= SCENE_HEIGHT)).toBe(true);
    }
  }
  expect(clips.size).toBe(100);
});

it('detects specific Vietnamese actions and keeps original text and source quantities', () => {
  expect(detectCookingAction('Tắt bếp')).toBe('turn-off');
  expect(detectCookingAction('Bật bếp lửa vừa')).toBe('heat');
  expect(detectCookingAction('Thái hạt lựu cà rốt')).toBe('dice');
  expect(detectCookingAction('Rắc tiêu vào chảo')).toBe('sprinkle');
  const steps = buildCookingScript({ ...recipe, steps: ['Thái hạt lựu cà rốt; xào trên lửa vừa.', recipe.steps[1]] });
  expect(steps.map((step) => step.action)).toEqual(['dice', 'stir', null]);
  expect(steps[0].ingredients).toEqual([expect.objectContaining({ name: 'Cà rốt', amount: '150 g' })]);
  expect(steps[1].original).toBe('xào trên lửa vừa.');
  expect(steps[1].ingredients).toEqual([]);
  expect(actionInstruction(COOKING_ACTIONS.dice, steps[0].ingredients)).toContain('Cà rốt');
  expect(buildCookingScript({ ...recipe, steps: [] })).toEqual([]);
  expect(buildCookingScript({ ...recipe, steps: ['Rửa sạch thịt gà sống.'] })[0].action).toBeNull();
});

it('reuses the cutting motion with another ingredient and differentiates heat levels', () => {
  const frame = (name: string) => buildCookingScene('dice', 3, ingredientPalette(name), ingredientKind(name)).runs;
  expect(frame('Cà rốt')).not.toEqual(frame('Cà chua'));
  expect(buildCookingScene('turn-off', 5).runs).not.toEqual(buildCookingScene('high-heat', 5).runs);
});

it('opens a recipe walkthrough, advances a frame and searches the art library', async () => {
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
  await fireEvent.press(screen.getByText('Thư viện 100 thao tác'));
  await fireEvent.changeText(screen.getByLabelText('Tìm thao tác'), 'tat bep');
  await fireEvent.press(screen.getByText('Tắt bếp'));
  expect(screen.getByText('Về danh sách thao tác')).toBeTruthy();
  await fireEvent.press(screen.getByText('Đậu phụ'));
  expect(screen.getByText('Nguyên liệu · Đậu phụ')).toBeTruthy();
});
