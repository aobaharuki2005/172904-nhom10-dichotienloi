import { StyleSheet, Text, View } from 'react-native';

import { SubHeader } from '@/components/SubHeader';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** Màn con chưa dựng: giữ Sub Header để quay lại được. */
export function PlaceholderScreen({ title, note }: { title: string; note: string }) {
  return (
    <View style={styles.root}>
      <SubHeader title={title} />
      <View style={styles.body}>
        <Text style={styles.text}>{note}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
});
