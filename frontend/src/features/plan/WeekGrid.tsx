import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { canEditMeal, dayLabel, dowLabel, dropLabel, hitCell, MEAL_SLOT_LABEL, MEAL_SLOTS, mealsOf, type CellRect, type Meal, type MealGrid, type MealSlot } from './plan';
import { checkKey, type RecipeCheck } from './queries';

const LONG_PRESS_MS = 350;
const MOVE_SLOP = 10;

type ViewNode = ComponentRef<typeof View>;
type CellState = 'empty' | 'ok' | 'short' | 'free';

interface Props {
  days: string[];
  today: string;
  grid: MealGrid;
  checks: Record<string, RecipeCheck>;
  onCellPress: (date: string, slot: MealSlot) => void;
  onDayPress: (date: string) => void;
  /** Thả món vào ô khác (C2); cha kiểm tra ngày đích (BR18) rồi gọi M03. */
  onDrop: (meal: Meal, date: string, slot: MealSlot) => void;
  /** Bật/tắt cuộn của màn cha khi đang kéo. */
  onDragActive?: (active: boolean) => void;
}

function cellState(meals: Meal[], checks: Record<string, RecipeCheck>): CellState {
  if (meals.length === 0) return 'empty';
  if (meals.some((m) => m.status === 'planned' && m.recipeId && checks[checkKey(m.recipeId, m.servings)]?.state === 'short')) return 'short';
  if (meals.every((m) => !m.recipeId)) return 'free';
  return 'ok';
}

interface DragState {
  meal: Meal;
  from: { date: string; slot: MealSlot };
  x: number;
  y: number;
  target: CellRect | null;
}

/** UC17 · A1 Lưới tuần: 7 cột ngày × 3 bữa; ô trống chạm để thêm món, ô có món chạm để xem ngày, nhấn giữ một món Dự kiến rồi kéo sang ô khác để chuyển (C2). */
export function WeekGrid({ days, today, grid, checks, onCellPress, onDayPress, onDrop, onDragActive }: Props) {
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const cellRefs = useRef(new Map<string, ViewNode | null>());
  const rects = useRef<CellRect[]>([]);
  const origin = useRef({ x: 0, y: 0 });
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const ghost = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  async function measureAll(): Promise<void> {
    await new Promise<void>((resolve) => {
      containerRef.current?.measure((_x, _y, _w, _h, pageX, pageY) => {
        origin.current = { x: pageX, y: pageY };
        resolve();
      });
      if (!containerRef.current) resolve();
    });
    const list: CellRect[] = [];
    await Promise.all(
      [...cellRefs.current.entries()].map(
        ([key, node]) =>
          new Promise<void>((resolve) => {
            if (!node) return resolve();
            node.measure((_x, _y, w, h, pageX, pageY) => {
              const [date, slot] = key.split('|');
              list.push({ date, slot: slot as MealSlot, x: pageX, y: pageY, w, h });
              resolve();
            });
          }),
      ),
    );
    rects.current = list;
  }

  async function startDrag(meal: Meal, x: number, y: number) {
    await measureAll();
    const next: DragState = { meal, from: { date: meal.date, slot: meal.mealSlot }, x, y, target: null };
    dragRef.current = next;
    ghost.setValue({ x: x - origin.current.x - 22, y: y - origin.current.y - 28 });
    setDrag(next);
    onDragActive?.(true);
  }

  function moveDrag(x: number, y: number) {
    const cur = dragRef.current;
    if (!cur) return;
    ghost.setValue({ x: x - origin.current.x - 22, y: y - origin.current.y - 28 });
    const hit = hitCell(rects.current, x, y);
    const target = hit && !(hit.date === cur.from.date && hit.slot === cur.from.slot) ? hit : null;
    const next = { ...cur, x, y, target };
    dragRef.current = next;
    setDrag(next);
  }

  function endDrag(drop: boolean) {
    const cur = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    onDragActive?.(false);
    if (drop && cur?.target) onDrop(cur.meal, cur.target.date, cur.target.slot);
  }

  return (
    <View ref={containerRef} collapsable={false} style={styles.grid}>
      <View style={styles.row}>
        <View style={styles.label} />
        {days.map((d) => {
          const isToday = d === today;
          return (
            <Pressable key={d} accessibilityRole="button" accessibilityLabel={`Xem ngày ${dayLabel(d)}`} style={[styles.dayHead, isToday && styles.dayToday]} onPress={() => onDayPress(d)}>
              <Text style={[styles.dayDow, isToday && styles.dayTodayText]}>{dowLabel(d)}</Text>
              <Text style={[styles.dayNum, isToday && styles.dayTodayText]}>{d.slice(8)}</Text>
            </Pressable>
          );
        })}
      </View>
      {MEAL_SLOTS.map((slot) => (
        <View key={slot} style={styles.row}>
          <Text style={styles.label}>{MEAL_SLOT_LABEL[slot]}</Text>
          {days.map((d) => {
            const meals = mealsOf(grid, d, slot);
            const state = cellState(meals, checks);
            const draggable = meals.find(canEditMeal);
            const dragging = drag?.meal.id === draggable?.id && !!drag;
            const isTarget = drag?.target?.date === d && drag.target.slot === slot;
            return (
              <Cell
                key={`${d}|${slot}`}
                setRef={(node) => cellRefs.current.set(`${d}|${slot}`, node)}
                state={state}
                meals={meals}
                faded={dragging}
                target={isTarget}
                label={`${MEAL_SLOT_LABEL[slot]} ${dayLabel(d)}`}
                draggable={draggable}
                onPress={() => (meals.length === 0 ? onCellPress(d, slot) : onDayPress(d))}
                onDragStart={(m, x, y) => void startDrag(m, x, y)}
                onDragMove={moveDrag}
                onDragEnd={() => endDrag(true)}
                onDragCancel={() => endDrag(false)}
              />
            );
          })}
        </View>
      ))}

      {drag ? (
        <>
          {drag.target ? <DropTooltip rect={drag.target} origin={origin.current} text={dropLabel(drag.target.date, drag.target.slot)} /> : null}
          <Animated.View pointerEvents="none" style={[styles.ghost, { transform: [...ghost.getTranslateTransform(), { rotate: '6deg' }] }]}>
            <Text style={styles.ghostText} numberOfLines={2}>{drag.meal.name}</Text>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

function DropTooltip({ rect, origin, text }: { rect: CellRect; origin: { x: number; y: number }; text: string }) {
  return (
    <View pointerEvents="none" style={[styles.tooltip, { left: Math.max(0, rect.x - origin.x - 24), top: rect.y - origin.y - 30 }]}>
      <Text style={styles.tooltipText}>{text}</Text>
    </View>
  );
}

interface CellProps {
  setRef: (node: ViewNode | null) => void;
  state: CellState;
  meals: Meal[];
  faded: boolean;
  target: boolean;
  label: string;
  draggable?: Meal;
  onPress: () => void;
  onDragStart: (meal: Meal, x: number, y: number) => void;
  onDragMove: (x: number, y: number) => void;
  onDragEnd: () => void;
  onDragCancel: () => void;
}

function Cell({ setRef, state, meals, faded, target, label, draggable, onPress, onDragStart, onDragMove, onDragEnd, onDragCancel }: CellProps) {
  const latest = useRef({ draggable, onPress, onDragStart, onDragMove, onDragEnd, onDragCancel });
  latest.current = { draggable, onPress, onDragStart, onDragMove, onDragEnd, onDragCancel };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(false);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          active.current = false;
          const { pageX, pageY } = e.nativeEvent;
          const meal = latest.current.draggable;
          if (!meal) return;
          timer.current = setTimeout(() => {
            active.current = true;
            latest.current.onDragStart(meal, pageX, pageY);
          }, LONG_PRESS_MS);
        },
        onPanResponderMove: (e, g) => {
          if (active.current) {
            latest.current.onDragMove(e.nativeEvent.pageX, e.nativeEvent.pageY);
            return;
          }
          if (Math.hypot(g.dx, g.dy) > MOVE_SLOP && timer.current) {
            clearTimeout(timer.current);
            timer.current = null;
          }
        },
        onPanResponderTerminationRequest: () => !active.current,
        onPanResponderRelease: (_e, g) => {
          if (timer.current) clearTimeout(timer.current);
          timer.current = null;
          if (active.current) {
            active.current = false;
            latest.current.onDragEnd();
          } else if (Math.hypot(g.dx, g.dy) <= MOVE_SLOP) latest.current.onPress();
        },
        onPanResponderTerminate: () => {
          if (timer.current) clearTimeout(timer.current);
          timer.current = null;
          if (active.current) {
            active.current = false;
            latest.current.onDragCancel();
          }
        },
      }),
    [],
  );

  const first = meals[0];
  const extra = meals.length > 1 ? meals.length - 1 : 0;
  const box = [styles.cell, state === 'empty' && styles.cellEmpty, state === 'ok' && styles.cellOk, state === 'short' && styles.cellShort, state === 'free' && styles.cellFree, target && styles.cellTarget, faded && styles.faded];

  return (
    <View
      ref={setRef}
      collapsable={false}
      accessible
      accessibilityRole="button"
      accessibilityLabel={state === 'empty' ? `Thêm món ${label}` : `${label}: ${first?.name ?? ''}`}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => latest.current.onPress()}
      style={box}
      {...pan.panHandlers}
    >
      {state === 'empty' ? <Icon name="plusSmall" size={16} color={colors.gray.g03} /> : null}
      {state !== 'empty' ? (
        <>
          <Text style={[styles.cellName, state === 'free' && styles.cellNameFree]} numberOfLines={2}>{first?.name}</Text>
          {state === 'short' ? <Text style={styles.warn}>!</Text> : state === 'ok' ? <Icon name="mark" size={14} color={colors.green.dark} /> : null}
          {extra > 0 ? <Text style={styles.extra}>{`+${extra}`}</Text> : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  label: { width: 32, fontFamily: font.medium, fontSize: 11, lineHeight: 14, color: colors.gray.g04 },
  dayHead: { flex: 1, alignItems: 'center', paddingVertical: 4, borderRadius: 8 },
  dayToday: { backgroundColor: colors.green.primary },
  dayDow: { fontFamily: font.medium, fontSize: 11, lineHeight: 14, color: colors.gray.g04 },
  dayNum: { fontFamily: font.semibold, fontSize: 14, lineHeight: 18, color: colors.black },
  dayTodayText: { color: colors.white },
  cell: { flex: 1, height: 56, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 3, paddingVertical: 6, borderWidth: 1, borderColor: 'transparent' },
  cellEmpty: { borderStyle: 'dashed', borderColor: colors.gray.g03 },
  cellOk: { backgroundColor: colors.green.light },
  cellShort: { backgroundColor: colors.amber.light, borderColor: colors.amber.primary },
  cellFree: { backgroundColor: colors.gray.g01 },
  cellTarget: { borderStyle: 'dashed', borderColor: colors.green.dark, borderWidth: 1.5 },
  faded: { opacity: 0.4 },
  cellName: { fontFamily: font.medium, fontSize: 10, lineHeight: 12, color: colors.black, textAlign: 'center' },
  cellNameFree: { color: colors.gray.g04 },
  warn: { fontFamily: font.bold, fontSize: 12, lineHeight: 14, color: colors.amber.dark },
  extra: { position: 'absolute', bottom: 2, right: 4, fontFamily: font.semibold, fontSize: 9, color: colors.green.dark },
  ghost: { position: 'absolute', left: 0, top: 0, width: 44, height: 56, borderRadius: 8, padding: 4, backgroundColor: colors.amber.light, borderWidth: 1, borderColor: colors.amber.primary, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
  ghostText: { fontFamily: font.medium, fontSize: 10, lineHeight: 12, color: colors.black, textAlign: 'center' },
  tooltip: { position: 'absolute', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: colors.green.dark },
  tooltipText: { fontFamily: font.semibold, fontSize: 11, lineHeight: 14, color: colors.white },
});
