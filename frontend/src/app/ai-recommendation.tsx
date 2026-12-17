import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useSessionStore } from '@/api';
import { Banner } from '@/components/Banner';
import { SubHeader } from '@/components/SubHeader';
import { rememberSpace } from '@/features/home/rememberedSpace';
import { AIRecommendations } from '@/features/plan/AIRecommendations';
import { useSpaceStore } from '@/state/space';
import { colors } from '@/theme/colors';

export default function AIRecommendationScreen() {
  const { spaceId, jobId } = useLocalSearchParams<{ spaceId?: string; jobId?: string }>();
  const setSpace = useSpaceStore((state) => state.setSpaceId);
  const userId = useSessionStore((state) => state.session?.userId);

  return (
    <View style={styles.screen}>
      <SubHeader title="Gợi ý bằng AI" />
      <ScrollView contentContainerStyle={styles.body}>
        {typeof spaceId === 'string' && spaceId && typeof jobId === 'string' && jobId ? (
          <AIRecommendations
            spaceId={spaceId}
            jobId={jobId}
            onOpen={(id, guide) => {
              setSpace(spaceId);
              if (userId) void rememberSpace(userId, spaceId);
              router.push({ pathname: '/recipe-detail', params: { id, ...(guide ? { guide: '1' } : {}) } });
            }}
          />
        ) : <Banner tone="warning" message="Không tìm thấy gợi ý AI." />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  body: { padding: 16 },
});
