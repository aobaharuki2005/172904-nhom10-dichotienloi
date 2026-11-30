import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { HomeExpiryCard } from '@/components/HomeExpiryCard';
import { HomeSuggestionCard } from '@/components/HomeSuggestionCard';
import { SearchBar } from '@/components/SearchBar';
import { TabHeader } from '@/features/home/TabHeader';
import { useExpirySummary } from '@/features/home/queries';
import { colors } from '@/theme/colors';

/** UC02 · A3 Trang chủ: tìm kiếm toàn cục (UC20) và thẻ sắp hết hạn (lối vào UC12 · B). */
export default function Home() {
  const expiry = useExpirySummary();
  const e = expiry.data;
  const hasAlert = !!e && e.expiring + e.expired > 0;
  return (
    <View style={styles.root}>
      <TabHeader title="Trang chủ" />
      <ScrollView contentContainerStyle={styles.body}>
        <SearchBar onPress={() => router.push('/search')} />
        {hasAlert && (
          <HomeExpiryCard
            summary={[e.expiring ? `${e.expiring} thực phẩm sắp hết hạn` : '', e.expired ? `${e.expired} đã hết hạn` : '']
              .filter(Boolean)
              .join(' · ')}
            names={[e.names.join(', '), e.expiredNames.join(', ')].filter(Boolean).join(' · ')}
            onPress={() => router.push('/expiring')}
          />
        )}
        <HomeSuggestionCard onPress={() => router.push('/recipe-suggestions')} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { gap: 16, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },
});
