import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, FlatList, Modal, PixelRatio, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { TextButton } from '@/components/TextButton';
import { colors } from '@/theme/colors';
import { contentLayout, useContentLayout } from '@/theme/contentLayout';
import { font } from '@/theme/typography';

import {
  actionInstruction, buildCookingScript, currentPhaseLabel,
  type CookingActionDef, type CookingScriptInput, type CookingStep, type IngredientCue,
} from './actions';
import { LEAF_CUT_FRAME_COUNT } from './cutScene';
import { ingredientKind } from './ingredients';
import { buildCookingScene, detailedLeafyCut } from './scene';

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
  const { expanded } = useContentLayout();
  const steps = useMemo(() => buildCookingScript(recipe), [recipe]);
  const [visibleSteps, setVisibleSteps] = useState<number[]>([]);
  const [reduced, setReduced] = useState(true);
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 55, minimumViewTime: 180 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: { index?: number; item: CookingStep }[] }) => {
    setVisibleSteps(viewableItems.flatMap(({ item, index }) => item.action && index !== undefined ? [index] : []));
  }).current;

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduced(enabled);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  return (
    <Modal visible animationType="none" onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView style={styles.page}>
        <View style={styles.header}>
          <Text numberOfLines={1} style={styles.heading}>Hướng dẫn nấu</Text>
          <TextButton label="Đóng" style={styles.close} onPress={onClose} />
        </View>
        <FlatList
          data={steps}
          extraData={visibleSteps}
          keyExtractor={(step) => String(step.index)}
          contentContainerStyle={[styles.body, expanded && styles.expandedBody]}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          ListHeaderComponent={<Text style={styles.heading}>{recipe.name}</Text>}
          ListEmptyComponent={<Text style={styles.text}>Công thức chưa có bước nấu.</Text>}
          renderItem={({ item: step, index }) => (
            <View style={styles.step}>
              <Text style={styles.meta}>Bước {step.index + 1} / {steps.length}{step.synthesized ? ' · gợi ý theo món' : ''}</Text>
              <Text style={styles.action}>{step.title}</Text>
              <Text style={styles.text}>{step.original}</Text>
              {step.action ? (
                <Demo action={step.def} ingredients={step.ingredients} animate={visibleSteps.includes(index) && !reduced} expanded={expanded} />
              ) : (
                <View style={styles.warning}>
                  <Text style={styles.action}>Lưu ý an toàn</Text>
                  <Text style={styles.text}>{step.instruction}</Text>
                  <Text style={styles.meta}>{step.tip}</Text>
                </View>
              )}
            </View>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

function Demo({ action, ingredients, animate, expanded }: { action: CookingActionDef; ingredients: IngredientCue[]; animate: boolean; expanded: boolean }) {
  const [frame, setFrame] = useState(0);
  const [artWidth, setArtWidth] = useState(0);
  const ingredient = ingredients[0];
  const name = ingredient?.name ?? '';
  const palette = ingredient?.palette;
  const kind = ingredientKind(name);
  const leafyCut = detailedLeafyCut(action.id, name);
  const frameCount = leafyCut ? LEAF_CUT_FRAME_COUNT : action.frameCount;
  const duration = leafyCut ? 2.7 : action.loopSec;

  useEffect(() => {
    if (!animate) return;
    let nextFrame = 0;
    setFrame(nextFrame);
    const timer = setInterval(() => {
      nextFrame += 1;
      setFrame(nextFrame);
      if (nextFrame === frameCount - 1) clearInterval(timer);
    }, duration * 1000 / frameCount);
    return () => clearInterval(timer);
  }, [animate, frameCount, duration]);

  const scene = useMemo(
    () => buildCookingScene(action.id, frame, palette, kind, leafyCut),
    [action.id, frame, palette, kind, leafyCut],
  );
  const density = PixelRatio.get();
  const pixel = Math.floor(artWidth * density / scene.width) / density;
  const phaseFrame = Math.floor(frame * action.frameCount / frameCount);

  return (
    <View style={[styles.demo, expanded && styles.expandedDemo]}>
      <View style={[styles.art, expanded && styles.expandedArt]} onLayout={({ nativeEvent }) => setArtWidth(nativeEvent.layout.width)}>
        <View
          accessible
          accessibilityLabel={`Minh họa ${action.verb}${name ? ` · ${name}` : ''}`}
          accessibilityRole="image"
          style={pixel > 0 ? { width: scene.width * pixel, height: scene.height * pixel } : { width: '100%', aspectRatio: scene.width / scene.height }}
        >
          {pixel > 0 ? scene.runs.map(({ x, y, w, h, color }, index) => (
            <View key={index} style={{
              position: 'absolute', backgroundColor: color,
              left: x * pixel, top: y * pixel, width: w * pixel, height: h * pixel,
            }} />
          )) : null}
        </View>
      </View>
      <View style={[styles.notes, expanded && styles.expandedNotes]}>
        <Text style={styles.meta}>{currentPhaseLabel({ def: action }, phaseFrame)}</Text>
        <Text style={styles.meta}>Dụng cụ · {action.tool}</Text>
        {ingredients.length > 0 ? (
          <Text style={styles.meta}>Nguyên liệu · {ingredients.map(({ name: ingredientName, amount }) => amount ? `${ingredientName} (${amount} cho cả công thức)` : ingredientName).join(', ')}</Text>
        ) : null}
        <Text style={styles.text}>{actionInstruction(action, ingredients)}</Text>
        <Text style={styles.meta}>{action.tip}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.white },
  header: { paddingHorizontal: 16, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  close: { minHeight: contentLayout.touchTarget },
  heading: { fontFamily: font.semibold, fontSize: 21, color: colors.black, flexShrink: 1 },
  body: { width: '100%', maxWidth: contentLayout.compactWidth, alignSelf: 'center', gap: contentLayout.sectionGap, padding: contentLayout.compactGutter, paddingBottom: 36 },
  expandedBody: { maxWidth: contentLayout.expandedWidth, paddingHorizontal: contentLayout.expandedGutter },
  step: { gap: 8 },
  art: { width: '100%', maxWidth: 448, overflow: 'hidden', borderRadius: 12, alignSelf: 'center', alignItems: 'center', backgroundColor: '#FFF5DF' },
  demo: { padding: 12, gap: 8, borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 16 },
  expandedDemo: { flexDirection: 'row', alignItems: 'flex-start', gap: contentLayout.sectionGap },
  expandedArt: { flex: 3, minWidth: 0, width: undefined },
  notes: { gap: 8 },
  expandedNotes: { flex: 2, minWidth: 0 },
  warning: { padding: 12, gap: 6, borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 16, backgroundColor: colors.gray.g01 },
  text: { fontFamily: font.regular, fontSize: 16, lineHeight: 23, color: colors.black },
  action: { fontFamily: font.semibold, fontSize: 17, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
});
