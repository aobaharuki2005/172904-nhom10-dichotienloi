import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { contentLayout, useContentLayout } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { Icon, type IconName } from './Icon';

export const TABS: { route: string; label: string; icon: IconName }[] = [
  { route: 'home', label: 'Trang chủ', icon: 'home' },
  { route: 'shopping', label: 'Mua sắm', icon: 'cart' },
  { route: 'fridge', label: 'Tủ lạnh', icon: 'fridge' },
  { route: 'recipes', label: 'Công thức', icon: 'recipe' },
  { route: 'plan', label: 'Kế hoạch', icon: 'calendar' },
];

/** Thanh tab 5 mục theo hi-fi: tab đang chọn xanh Green/Secondary, còn lại Gray/04. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { bottom, left, right } = useSafeAreaInsets();
  const { expanded } = useContentLayout();
  return (
    <View style={[styles.bar, { paddingBottom: bottom, paddingLeft: left, paddingRight: right }]}>
      <View style={styles.row}>
        {TABS.map((tab) => {
          const index = state.routes.findIndex((r) => r.name === tab.route);
          if (index < 0) return null;
          const active = state.index === index;
          const color = active ? colors.green.dark : colors.gray.g04;
          return (
            <Pressable
              key={tab.route}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              style={({ pressed }) => [styles.tab, expanded && styles.expandedTab, active && styles.active, pressed && styles.pressed]}
              onPress={() => {
                if (!active) navigateToTab(state.routes[index].key);
              }}
            >
              <Icon name={tab.icon} color={color} />
              <Text style={[styles.label, { color, fontFamily: active ? font.semibold : font.medium }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.white, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.gray.g02 },
  row: { alignSelf: 'center', width: '100%', maxWidth: contentLayout.expandedWidth, flexDirection: 'row', paddingHorizontal: 4, paddingVertical: 4, gap: 2 },
  tab: { flex: 1, minWidth: 0, minHeight: contentLayout.touchTarget + 4, justifyContent: 'center', alignItems: 'center', gap: 2, paddingVertical: 4, borderRadius: contentLayout.controlRadius },
  expandedTab: { flexDirection: 'row', gap: 8 },
  active: { backgroundColor: colors.green.light },
  pressed: { opacity: 0.7 },
  label: { flexShrink: 1, textAlign: 'center', fontSize: 11, lineHeight: 15 },
});
