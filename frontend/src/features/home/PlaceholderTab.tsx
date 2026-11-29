import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

import { TabHeader } from './TabHeader';

/** Tab chưa dựng: giữ App Header và thanh tab để điều hướng thử. */
export function PlaceholderTab({ title }: { title: string }) {
  return (
    <View style={styles.root}>
      <TabHeader title={title} />
      <View style={styles.body}>
        <Text style={styles.text}>{title} – chưa dựng</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
});
