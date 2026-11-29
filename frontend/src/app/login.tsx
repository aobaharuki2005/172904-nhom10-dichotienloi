import { Stack } from 'expo-router';
import { Text, View } from 'react-native';

// Chờ dựng UC02 · A2 Đăng nhập.
export default function Login() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Stack.Screen options={{ headerShown: true, title: 'Đăng nhập' }} />
      <Text>UC02 · A2 (chưa dựng)</Text>
    </View>
  );
}
