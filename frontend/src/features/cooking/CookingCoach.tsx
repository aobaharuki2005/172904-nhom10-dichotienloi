import { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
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
import { ingredientKind, ingredientPalette, normalizeVi } from './ingredients';
import { buildCookingScene, SCENE_HEIGHT, SCENE_WIDTH } from './scene';

const actions = Object.values(COOKING_ACTIONS);
const examples = ['Cà chua', 'Cà rốt', 'Rau cải', 'Đậu phụ', 'Trứng', 'Cá', 'Thịt', 'Nước dùng'];

function defaultExample(action: CookingActionDef): string {
  if (action.effect === 'egg' || action.id === 'whisk') return 'Trứng';
  if (action.id === 'debone' || action.id === 'descale' || action.id === 'cleave') return 'Cá';
  if (action.motion === 'measure' || action.id === 'ladle') return 'Nước dùng';
  return action.id === 'dice' ? 'Cà rốt' : examples[0];
}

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
  const [mode, setMode] = useState<'recipe' | 'library'>('recipe');
  const [stepIndex, setStepIndex] = useState(0);
  const [query, setQuery] = useState('');
  const [sample, setSample] = useState(examples[0]);
  const [picked, setPicked] = useState<CookingActionDef | null>(null);
  const steps = useMemo(() => buildCookingScript(recipe), [recipe]);
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const filter = normalizeVi(query);
  const filtered = actions.filter((action) => normalizeVi(`${action.label} ${action.tool}`).includes(filter));

  return (
    <Modal visible animationType="none" onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView style={styles.page}>
        <View style={styles.header}>
          <Text numberOfLines={1} style={styles.heading}>Hướng dẫn nấu</Text>
          <TextButton label="Đóng" onPress={onClose} />
        </View>
        <View style={styles.tabs}>
          <Tab label="Theo công thức" selected={mode === 'recipe'} onPress={() => setMode('recipe')} />
          <Tab label={`Thư viện ${actions.length} thao tác`} selected={mode === 'library'} onPress={() => setMode('library')} />
        </View>
        {mode === 'recipe' ? (
          <>
            <ScrollView key={step?.index} contentContainerStyle={styles.body}>
              <Text style={styles.heading}>{recipe.name}</Text>
              {step ? (
                <>
                  <Text style={styles.meta}>Bước {step.index + 1} / {steps.length}</Text>
                  <Text style={styles.text}>{step.original}</Text>
                  {step.action ? (
                    <Demo key={`step-${step.index}-${step.action}`} action={COOKING_ACTIONS[step.action]} ingredients={step.ingredients} />
                  ) : <Text style={styles.meta}>Bước này chưa có hình minh họa. Bạn vẫn có thể làm theo công thức ở trên.</Text>}
                </>
              ) : <Text style={styles.text}>Công thức chưa có bước nấu. Bạn có thể xem kỹ thuật trong thư viện.</Text>}
            </ScrollView>
            {step ? (
              <View style={styles.footer}>
                <Button label="Bước trước" variant="secondary" disabled={step.index === 0} onPress={() => setStepIndex(step.index - 1)} />
                <Button label="Bước tiếp" variant="secondary" disabled={step.index === steps.length - 1} onPress={() => setStepIndex(step.index + 1)} />
              </View>
            ) : null}
          </>
        ) : picked ? (
          <ScrollView contentContainerStyle={styles.body}>
            <TextButton label="Về danh sách thao tác" onPress={() => setPicked(null)} />
            <Text style={styles.meta}>Nguyên liệu minh họa</Text>
            <View style={styles.samples}>
              {examples.map((name) => (
                <Tab key={name} label={name} selected={sample === name} onPress={() => setSample(name)} />
              ))}
            </View>
            <Demo key={`${picked.id}-${sample}`} action={picked} ingredients={[{ name: sample, amount: '', palette: ingredientPalette(sample) }]} />
          </ScrollView>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(action) => action.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.body}
            ListHeaderComponent={<TextInput accessibilityLabel="Tìm thao tác" placeholder="Tìm thao tác hoặc dụng cụ" value={query} onChangeText={setQuery} style={styles.search} />}
            ListEmptyComponent={<Text style={styles.text}>Không tìm thấy thao tác.</Text>}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" onPress={() => { setPicked(item); setSample(defaultExample(item)); }} style={styles.actionRow}>
                <Text style={styles.action}>{item.label}</Text><Text style={styles.meta}>{item.tool}</Text>
              </Pressable>
            )}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

function Demo({ action, ingredients }: { action: CookingActionDef; ingredients: IngredientCue[] }) {
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [frame, setFrame] = useState(0);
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
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (!playing || reduced) return;
    const handle = setInterval(
      () => setFrame((value) => (value + 1) % action.frameCount),
      action.loopSec * 1000 / action.frameCount,
    );
    return () => clearInterval(handle);
  }, [playing, reduced, action]);

  const scene = useMemo(() => buildCookingScene(action.id, frame, palette, kind), [action.id, frame, palette, kind]);

  return (
    <View style={styles.demo}>
      <Text style={styles.action}>{action.label}</Text>
      {ingredients.length > 1 ? (
        <View style={styles.samples}>
          {ingredients.map(({ name }, index) => (
            <Tab key={name} label={name} selected={ingredientIndex === index} onPress={() => {
              setIngredientIndex(index);
              setFrame(0);
            }} />
          ))}
        </View>
      ) : null}
      <View style={styles.art} accessible accessibilityLabel={`Minh họa ${action.verb}`} accessibilityRole="image">
        {scene.runs.map(({ x, y, w, h, color }) => (
          <View key={`${x}:${y}`} style={{
            position: 'absolute', backgroundColor: color,
            left: `${x / SCENE_WIDTH * 100}%`, top: `${y / SCENE_HEIGHT * 100}%`,
            width: `${w / SCENE_WIDTH * 100}%`, height: `${h / SCENE_HEIGHT * 100}%`,
          }} />
        ))}
      </View>
      <Text style={styles.meta}>{currentPhaseLabel(action, frame)} · {frame + 1}/{action.frameCount}</Text>
      <View style={styles.controls}>
        {!reduced ? <TextButton label={playing ? 'Tạm dừng' : 'Phát minh họa'} onPress={() => setPlaying(!playing)} /> : null}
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
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  samples: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { paddingHorizontal: 12, minHeight: 44, justifyContent: 'center', borderRadius: 20, backgroundColor: colors.gray.g01 },
  selected: { backgroundColor: colors.green.dark },
  tabText: { fontFamily: font.semibold, color: colors.green.dark },
  selectedText: { color: colors.white },
  body: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 12, padding: 16, paddingBottom: 36 },
  art: { width: '100%', maxWidth: 448, aspectRatio: SCENE_WIDTH / SCENE_HEIGHT, overflow: 'hidden', borderRadius: 12, alignSelf: 'center', backgroundColor: '#FFF5DF' },
  demo: { padding: 12, gap: 8, borderWidth: 1, borderColor: colors.gray.g02, borderRadius: 16 },
  footer: { flexDirection: 'row', justifyContent: 'space-evenly', borderTopWidth: 1, borderColor: colors.gray.g02 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  text: { fontFamily: font.regular, fontSize: 16, lineHeight: 23, color: colors.black },
  action: { fontFamily: font.semibold, fontSize: 17, color: colors.black },
  meta: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  search: { minHeight: 48, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.gray.g01, color: colors.black },
  actionRow: { minHeight: 52, justifyContent: 'center', gap: 3, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
});
