import { Stack } from 'expo-router';
import { Text, View } from 'react-native';

// Chờ dựng UC01 · 01 Đăng ký.
export default function Register() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Stack.Screen options={{ headerShown: true, title: 'Đăng ký' }} />
      <Text>UC01 · 01 (chưa dựng)</Text>
    </View>
  );
}
