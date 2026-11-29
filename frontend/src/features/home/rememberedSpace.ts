import * as SecureStore from 'expo-secure-store';

// Backend chỉ đặt lastSpaceId lúc đăng ký và không có API đổi, nên app nhớ không gian gần nhất theo từng tài khoản.
const key = (userId: string) => `dicho.space.${userId}`;

export async function getRememberedSpace(userId: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key(userId));
  } catch {
    return null;
  }
}

export async function rememberSpace(userId: string, spaceId: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key(userId), spaceId);
  } catch {
    // Không lưu được thì lần sau rơi về lastSpaceId của backend.
  }
}
