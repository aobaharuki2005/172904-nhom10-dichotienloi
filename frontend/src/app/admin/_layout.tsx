import { Stack } from 'expo-router';

/** Khu vực Quản trị riêng của quản trị viên: không có thanh tab (BR23). */
export default function AdminLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
