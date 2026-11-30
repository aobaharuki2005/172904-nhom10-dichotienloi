import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Toast } from '@/components/Toast';
import { hydrateSession, isApiError, useSessionStore } from '@/api';

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: (count, e) => count < 2 && isApiError(e) && e.isOffline },
          mutations: { retry: false },
        },
      }),
  );
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const ready = useSessionStore((s) => s.ready);
  const signedIn = useSessionStore((s) => !!s.session);
  const isAdmin = useSessionStore((s) => s.role === 'admin');

  useEffect(() => {
    hydrateSession();
  }, []);

  useEffect(() => {
    if (!signedIn) queryClient.clear();
  }, [signedIn, queryClient]);

  if (!fontsLoaded || !ready) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={!signedIn}>
            <Stack.Screen name="index" />
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
            <Stack.Screen name="forgot-password" />
            <Stack.Screen name="reset-password" />
            <Stack.Screen name="verify" />
          </Stack.Protected>
          <Stack.Protected guard={signedIn && isAdmin}>
            <Stack.Screen name="admin" />
          </Stack.Protected>
          <Stack.Protected guard={signedIn && !isAdmin}>
            <Stack.Screen name="(app)" />
            <Stack.Screen name="inbox" />
            <Stack.Screen name="group" />
            <Stack.Screen name="group-create" />
            <Stack.Screen name="group-invite" />
            <Stack.Screen name="group-join" />
            <Stack.Screen name="group-join-confirm" />
            <Stack.Screen name="group-scan" />
          </Stack.Protected>
          <Stack.Protected guard={signedIn}>
            <Stack.Screen name="change-password" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="settings" />
          </Stack.Protected>
        </Stack>
        <Toast />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
