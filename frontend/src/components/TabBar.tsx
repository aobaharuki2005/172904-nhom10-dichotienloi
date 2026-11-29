import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: bottom }]}>
      {TABS.map((tab) => {
        const index = state.routes.findIndex((r) => r.name === tab.route);
        const active = state.index === index;
        const color = active ? colors.green.secondary : colors.gray.g04;
        return (
          <Pressable
            key={tab.route}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            style={styles.tab}
            onPress={() => {
              if (!active) navigateToTab(state.routes[index].key);
            }}
          >
            <Icon name={tab.icon} color={active ? colors.green.primary : colors.gray.g04} />
            <Text style={[styles.label, { color, fontFamily: active ? font.semibold : font.medium }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.gray.g02 },
  tab: { flex: 1, alignItems: 'center', gap: 4, paddingTop: 8, paddingBottom: 4 },
  label: { fontSize: 11, lineHeight: 14 },
});
