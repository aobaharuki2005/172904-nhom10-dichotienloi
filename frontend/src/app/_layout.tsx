import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Toast } from '@/components/Toast';
import { hydrateSession, isApiError, useSessionStore } from '@/api';
import { ADMIN_ROUTES, PUBLIC_ROUTES, SHARED_ROUTES, USER_ROUTES } from '@/features/auth/routeAccess';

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

  // React Native không có sự kiện focus của cửa sổ: báo cho React Query khi app trở lại để tải lại các truy vấn cũ hoặc lỗi.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => sub.remove();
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
            {PUBLIC_ROUTES.map((name) => (
              <Stack.Screen key={name} name={name} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={signedIn && isAdmin}>
            {ADMIN_ROUTES.map((name) => (
              <Stack.Screen key={name} name={name} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={signedIn && !isAdmin}>
            {USER_ROUTES.map((name) => (
              <Stack.Screen key={name} name={name} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={signedIn}>
            {SHARED_ROUTES.map((name) => (
              <Stack.Screen key={name} name={name} />
            ))}
          </Stack.Protected>
        </Stack>
        <Toast />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
