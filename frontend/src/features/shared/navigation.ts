import { router, type Href } from 'expo-router';

export function backOrReplace(fallback: Href = '/(app)/home') {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(fallback);
}
