import { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo, Modal, PixelRatio, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { TextButton } from '@/components/TextButton';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import {
  actionInstruction, buildCookingScript, COOKING_ACTIONS, currentPhaseLabel,
  type CookingActionDef, type CookingScriptInput, type IngredientCue,
} from './actions';
import { ingredientKind } from './ingredients';
import { buildCookingScene } from './scene';

export function CookingCoach({ recipe, initiallyOpen = false }: { recipe: CookingScriptInput; initiallyOpen?: boolean }) {
  const [visible, setVisible] = useState(initiallyOpen);
  return (
    <>
      <Button label="Xem hướng dẫn nấu bằng hình" variant="secondary" onPress={() => setVisible(true)} />
      {visible ? <CoachModal recipe={recipe} onClose={() => setVisible(false)} /> : null}
    </>
  );
}

function CoachModal({ recipe, onClose }: { recipe: CookingScriptInput; onClose: () => void }) {
  const [stepIndex, setStepIndex] = useState(0);
  const steps = useMemo(() => buildCookingScript(recipe), [recipe]);
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  return (
    <Modal visible animationType="none" onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView style={styles.page}>
        <View style={styles.header}>
          <Text numberOfLines={1} style={styles.heading}>Hướng dẫn nấu</Text>
          <TextButton label="Đóng" onPress={onClose} />
        </View>
        <ScrollView key={step?.index} contentContainerStyle={styles.body}>
          <Text style={styles.heading}>{recipe.name}</Text>
          {step ? (
            <>
              <Text style={styles.meta}>Bước {step.index + 1} / {steps.length}</Text>
              {steps.length !== recipe.steps?.filter((entry) => entry.trim()).length ? (
                <Text style={styles.meta}>Từ bước {step.sourceIndex + 1} trong công thức</Text>
              ) : null}
              <Text style={styles.text}>{step.original}</Text>
              {step.action ? (
                <Demo key={`step-${step.index}-${step.action}`} action={COOKING_ACTIONS[step.action]} ingredients={step.ingredients} />
              ) : <Text style={styles.meta}>Bước này chưa có hình minh họa. Bạn vẫn có thể làm theo công thức ở trên.</Text>}
            </>
          ) : <Text style={styles.text}>Công thức chưa có bước nấu.</Text>}
        </ScrollView>
        {step ? (
          <View style={styles.footer}>
            <Button label="Bước trước" variant="secondary" disabled={step.index === 0} onPress={() => setStepIndex(step.index - 1)} />
            <Button label="Bước tiếp" variant="secondary" disabled={step.index === steps.length - 1} onPress={() => setStepIndex(step.index + 1)} />
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

function Demo({ action, ingredients }: { action: CookingActionDef; ingredients: IngredientCue[] }) {
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(true);
  const [frame, setFrame] = useState(0);
  const [canvasWidth, setCanvasWidth] = useState(0);
  const [ingredientIndex, setIngredientIndex] = useState(0);
  const ingredient = ingredients[ingredientIndex];
  const orderedIngredients = ingredient ? [ingredient, ...ingredients.filter((item) => item !== ingredient)] : ingredients;
  const palette = ingredient?.palette;
  const kind = ingredientKind(ingredient?.name ?? '');
  const advance = () => setFrame((value) => (value + 1) % action.frameCount);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduced(enabled);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      setReduced(enabled);
      if (enabled) setPlaying(false);
    });
    return () => { mounted = false; subscription.remove(); };
  }, []);

  const lastFrame = action.frameCount - 1;
  const animating = playing && !reduced && frame < lastFrame;
  useEffect(() => {
    if (!animating) return;
    const timer = setTimeout(() => setFrame(frame + 1), action.loopSec * 1000 / action.frameCount);
    return () => clearTimeout(timer);
  }, [animating, frame, action.frameCount, action.loopSec]);

  const scene = useMemo(() => buildCookingScene(action.id, frame, palette, kind), [action.id, frame, palette, kind]);
  const ratio = PixelRatio.get();
  const pixel = Math.floor(canvasWidth * ratio / scene.width) / ratio;

  return (
    <View style={styles.demo}>
      <Text style={styles.action}>{action.label}</Text>
      {ingredients.length > 1 ? (
        <View style={styles.samples}>
          {ingredients.map(({ name }, index) => (
            <Tab key={name} label={name} selected={ingredientIndex === index} onPress={() => {
              setIngredientIndex(index);
              setPlaying(true);
              setFrame(0);
            }} />
          ))}
        </View>
      ) : null}
      <View style={styles.art} onLayout={(event) => setCanvasWidth(event.nativeEvent.layout.width)}>
        <View accessible accessibilityLabel={`Clip ${action.verb}${ingredient ? ` · ${ingredient.name}` : ''}`}
          accessibilityRole="image" style={pixel > 0 ? { width: scene.width * pixel, height: scene.height * pixel } : { width: '100%', aspectRatio: scene.width / scene.height }}>
          {pixel > 0 ? scene.runs.map(({ x, y, w, h, color }, index) => (
            <View key={index} style={{
              position: 'absolute', backgroundColor: color,
              left: x * pixel, top: y * pixel, width: w * pixel, height: h * pixel,
            }} />
          )) : null}
        </View>
      </View>
      <Text style={styles.meta}>{currentPhaseLabel(action, frame)} · {frame + 1}/{action.frameCount}</Text>
      <View style={styles.controls}>
        {!reduced ? (
          <TextButton label={animating ? 'Tạm dừng' : frame === lastFrame ? 'Xem lại clip' : 'Phát clip'} onPress={() => {
            if (frame === lastFrame) setFrame(0);
            setPlaying(!animating);
          }} />
        ) : null}
        <TextButton label="Khung tiếp" onPress={() => { setPlaying(false); advance(); }} />
      </View>
      <Text style={styles.meta}>Dụng cụ · {action.tool}</Text>
      {ingredients.length > 0 ? (
        <Text style={styles.meta}>Nguyên liệu · {ingredients.map(({ name, amount }) => amount ? `${name} (${amount} cho cả công thức)` : name).join(', ')}</Text>
      ) : null}
      <Text style={styles.text}>{actionInstruction(action, orderedIngredients)}</Text>
      <Text style={styles.meta}>{action.tip}</Text>
    </View>
  );
}

function Tab({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.tab, selected && styles.selected]}>
      <Text style={[styles.tabText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.white },
  header: { paddingHorizontal: 16, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { fontFamily: font.semibold, fontSize: 21, color: colors.black, flexShrink: 1 },
  samples: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { paddingHorizontal: 12, minHeight: 44, justifyContent: 'center', borderRadius: 20, backgroundColor: colors.gray.g01 },
  selected: { backgroundColor: colors.green.dark },
  tabText: { fontFamily: font.semibold, color: colors.green.dark },
  selectedText: { color: colors.white },
  body: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 12, padding: 16, paddingBottom: 36 },
  art: { width: '100%', maxWidth: 448, alignItems: 'center', overflow: 'hidden', borderRadius: 12, alignSelf: 'center', backgroundColor: '#FFF5DF' },
  demo: { padding: 12, gap: 8, borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 16 },
  footer: { flexDirection: 'row', justifyContent: 'space-evenly', borderTopWidth: 1, borderColor: colors.gray.g02 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  text: { fontFamily: font.regular, fontSize: 16, lineHeight: 23, color: colors.black },
  action: { fontFamily: font.semibold, fontSize: 17, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
