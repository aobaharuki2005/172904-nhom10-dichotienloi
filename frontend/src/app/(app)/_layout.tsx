import { Tabs } from 'expo-router';
import { useEffect } from 'react';

import { TabBar } from '@/components/TabBar';
import { useSessionStore } from '@/api';
import { pickInitialSpace } from '@/features/auth/login';
import { getRememberedSpace } from '@/features/home/rememberedSpace';
import { useProfile, useSpaces } from '@/features/home/queries';
import { useSpaceStore } from '@/state/space';

/** Khi chưa chọn không gian (vừa đăng nhập hoặc mở lại app), mở không gian gần nhất. */
function useInitialSpace() {
  const spaceId = useSpaceStore((s) => s.spaceId);
  const setSpaceId = useSpaceStore((s) => s.setSpaceId);
  const profile = useProfile();
  const spaces = useSpaces();
  const userId = useSessionStore((s) => s.session?.userId);
  useEffect(() => {
    if (spaceId || !userId || !profile.data || !spaces.data) return;
    let cancelled = false;
    getRememberedSpace(userId).then((remembered) => {
      if (!cancelled) setSpaceId(pickInitialSpace(profile.data, spaces.data, remembered));
    });
    return () => {
      cancelled = true;
    };
  }, [spaceId, userId, profile.data, spaces.data, setSpaceId]);
}

export default function AppLayout() {
  useInitialSpace();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="shopping" />
      <Tabs.Screen name="fridge" />
      <Tabs.Screen name="recipes" />
      <Tabs.Screen name="plan" />
    </Tabs>
  );
}
