import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/features/auth/PlaceholderScreen';

// Chờ dựng UC01 · 02 Nhập mã xác thực.
export default function Verify() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  return <PlaceholderScreen title="Nhập mã xác thực" note={`UC01 · 02 (chưa dựng)${email ? ` · ${email}` : ''}`} />;
}
