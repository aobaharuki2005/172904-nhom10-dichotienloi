import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { GROUP_MSG, parseInviteQr } from '@/features/groups/groups';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC06 · E04/E05 Xin quyền camera và quét QR mời; mã đọc được chuyển về màn nhập mã. */
export default function GroupScan() {
  const { top, bottom } = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);

  function onScanned({ data }: { data: string }) {
    if (handled.current) return;
    const code = parseInviteQr(data);
    if (!code) {
      setError(GROUP_MSG.invalidCode);
      return;
    }
    handled.current = true;
    router.replace({ pathname: '/group-join', params: { code } });
  }

  const denied = permission && !permission.granted && !permission.canAskAgain;
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={() => router.back()}>
          <Icon name="clear" size={24} color={colors.white} />
        </Pressable>
        <Text style={styles.title}>Quét mã QR</Text>
      </View>
      <View style={styles.body}>
        {permission?.granted ? (
          <>
            <CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={onScanned} />
            <Text style={styles.hint}>Đưa mã QR mời vào trong khung</Text>
          </>
        ) : (
          <View style={styles.permission}>
            <Text style={styles.hint}>Ứng dụng dùng camera để quét mã QR mời vào nhóm.</Text>
            {!denied ? <Button label="Cho phép camera" onPress={() => void requestPermission()} /> : <Text style={styles.hint}>Camera chưa được cấp quyền. Bạn có thể bật trong Cài đặt hệ thống hoặc nhập mã thủ công.</Text>}
          </View>
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
      <View style={[styles.footer, { paddingBottom: bottom + 16 }]}>
        <Button label="Nhập mã thủ công" variant="secondary" style={styles.manual} onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.black },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingBottom: 8 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.semibold, fontSize: 18, color: colors.white },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 16 },
  camera: { width: 280, height: 280, borderRadius: 16, overflow: 'hidden' },
  permission: { gap: 16, alignSelf: 'stretch' },
  hint: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.white },
  error: { textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: '#FF8A80' },
  footer: { paddingHorizontal: 16 },
  manual: { backgroundColor: colors.gray.g01 },
});
