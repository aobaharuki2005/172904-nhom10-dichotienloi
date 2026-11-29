import { useQuery } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { API_BASE_URL } from '@/api';
import { colors } from '@/theme/colors';

// Màn tạm để kiểm tra kết nối backend; thay bằng Màn chào (UC02 · A1) ở luồng K1.
export default function Index() {
  const ready = useQuery({
    queryKey: ['readyz'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/readyz`);
      return res.ok;
    },
  });

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Đi chợ thông minh</Text>
      <Text style={styles.body}>API: {API_BASE_URL}</Text>
      <Text style={styles.body}>
        Backend: {ready.isPending ? 'đang kiểm tra…' : ready.data ? 'sẵn sàng' : 'không kết nối được'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, gap: 8 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24, color: colors.green.dark },
  body: { fontFamily: 'Inter_400Regular', fontSize: 14, color: colors.gray.g04 },
});
