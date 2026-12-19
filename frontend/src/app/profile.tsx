import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AccountPolicyLinks } from '@/components/AccountPolicyLinks';
import { Avatar } from '@/components/Avatar';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { SubHeader } from '@/components/SubHeader';
import { accountErrorMessage, deleteAccount, updateProfile } from '@/features/account/account';
import { AVATAR_ERROR, isRejectedImage, uploadAvatar, validateAvatar, type PickedImage } from '@/features/account/media';
import { loadErrorMessage } from '@/features/home/loadError';
import { useProfile } from '@/features/home/queries';
import { contentFrame } from '@/theme/contentLayout';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

type Locale = 'vi' | 'en';
const SAVED = 'Đã lưu thay đổi.';

/** MSG02: họ tên 2–50 ký tự. */
export function validateName(value: string): string | null {
  const length = value.trim().length;
  return length >= 2 && length <= 50 ? null : 'Họ và tên không hợp lệ: 2–50 ký tự.';
}

export default function ProfileScreen() {
  const profile = useProfile();
  const queryClient = useQueryClient();
  const data = profile.data;
  const [name, setName] = useState('');
  const [locale, setLocale] = useState<Locale>('vi');
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'error' | 'success' } | null>(null);
  const [saving, setSaving] = useState(false);
  const [sourceSheet, setSourceSheet] = useState(false);
  const [deleteSheet, setDeleteSheet] = useState(false);
  const [password, setPassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (data) {
      setName(data.fullName);
      setLocale(data.locale);
    }
  }, [data?.id, data?.version]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = !!data && (name.trim() !== data.fullName || locale !== data.locale || !!picked);

  async function pick(source: 'library' | 'camera') {
    setSourceSheet(false);
    const request = source === 'camera' ? ImagePicker.requestCameraPermissionsAsync : ImagePicker.requestMediaLibraryPermissionsAsync;
    const permission = await request();
    if (!permission.granted) return;
    const launch = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await launch({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const image: PickedImage = { uri: asset.uri, mimeType: asset.mimeType, fileSize: asset.fileSize };
    const error = validateAvatar(image);
    if (error) {
      setMessage({ text: error, tone: 'error' });
      return;
    }
    setMessage(null);
    setPicked(image);
  }

  async function save() {
    if (!data || saving) return;
    const error = validateName(name);
    setNameError(error);
    if (error) return;
    setSaving(true);
    setMessage(null);
    try {
      const patch: Parameters<typeof updateProfile>[0] = {};
      if (name.trim() !== data.fullName) patch.fullName = name.trim();
      if (locale !== data.locale) patch.locale = locale;
      if (picked) {
        try {
          patch.avatarObjectId = await uploadAvatar(data.id, picked);
        } catch (e) {
          if (isRejectedImage(e)) {
            setMessage({ text: AVATAR_ERROR, tone: 'error' });
            return;
          }
          throw e;
        }
      }
      await updateProfile(patch, data.version);
      setPicked(null);
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      setMessage({ text: SAVED, tone: 'success' });
    } catch (e) {
      setMessage({ text: accountErrorMessage(e), tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!password || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount(password);
      setDeleteSheet(false);
      router.replace('/');
    } catch (e) {
      setDeleteError(accountErrorMessage(e));
    } finally {
      setDeleting(false);
    }
  }

  function closeDelete() {
    setDeleteSheet(false);
    setPassword('');
    setDeleteError(null);
  }

  return (
    <View style={styles.screen}>
      <SubHeader title="Hồ sơ cá nhân" />
      <ScrollView contentContainerStyle={[styles.content, contentFrame.form]} keyboardShouldPersistTaps="handled">
        {message ? <Banner message={message.text} tone={message.tone} /> : null}
        {!data && profile.isError ? <Banner message={loadErrorMessage(profile.error)} actionLabel="Thử lại" onAction={() => void profile.refetch()} /> : null}
        {!data && !profile.isError ? <Text style={styles.muted}>Đang tải hồ sơ…</Text> : null}
        {data ? <>
        <View style={styles.avatarBlock}>
          <Avatar objectId={data.avatarObjectId} uri={picked?.uri} name={name} size={88} label="Ảnh đại diện" />
          <Pressable accessibilityRole="button" accessibilityLabel="Đổi ảnh" style={styles.changePhoto} onPress={() => setSourceSheet(true)}>
            <Text style={styles.changePhotoText}>Đổi ảnh</Text>
          </Pressable>
        </View>
        <Field label="Họ và tên *" value={name} onChangeText={(value) => { setName(value); setNameError(null); }} error={nameError ?? undefined} hint="2–50 ký tự" maxLength={60} />
        <Field label="Email" value={data?.email ?? ''} editable={false} hint="Email không thể thay đổi." />
        <View style={styles.localeBlock}>
          <Text style={styles.localeLabel}>Ngôn ngữ hiển thị</Text>
          <View style={styles.pills}>
            {([['vi', 'Tiếng Việt'], ['en', 'English']] as const).map(([value, label]) => (
              <Pressable key={value} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ selected: locale === value }} onPress={() => setLocale(value)} style={[styles.pill, locale === value && styles.pillOn]}>
                <Text style={[styles.pillText, locale === value && styles.pillTextOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <AccountPolicyLinks />
        <Button label="Xóa tài khoản" variant="danger" onPress={() => setDeleteSheet(true)} />
        </> : null}
      </ScrollView>
      <BottomCtaBar>
        <Button label="Lưu" disabled={!dirty} loading={saving} onPress={() => void save()} />
      </BottomCtaBar>

      <Modal transparent visible={sourceSheet} animationType="slide" onRequestClose={() => setSourceSheet(false)}>
        <Pressable style={styles.overlay} onPress={() => setSourceSheet(false)} />
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Chọn nguồn ảnh</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Chọn từ thư viện" style={styles.sourceRow} onPress={() => void pick('library')}><Text style={styles.sourceText}>Chọn từ thư viện</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Chụp ảnh" style={styles.sourceRow} onPress={() => void pick('camera')}><Text style={styles.sourceText}>Chụp ảnh</Text></Pressable>
        </View>
      </Modal>

      <Modal transparent visible={deleteSheet} animationType="slide" onRequestClose={closeDelete}>
        <Pressable style={styles.overlay} onPress={closeDelete} />
        <KeyboardAvoidingView behavior="padding">
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Xóa tài khoản</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close} onPress={closeDelete}><Icon name="clear" size={22} color={colors.gray.g04} /></Pressable>
            </View>
            <Text style={styles.sheetBody}>{`Bạn có chắc chắn muốn xóa tài khoản ${data?.email ?? ''}? Mọi phiên đăng nhập bị thu hồi ngay; sau 30 ngày dữ liệu cá nhân bị xóa, dữ liệu đã đóng góp trong nhóm hiển thị là "Người dùng đã xóa".`}</Text>
            <Field label="Nhập mật khẩu để xác nhận *" value={password} onChangeText={(value) => { setPassword(value); setDeleteError(null); }} secureTextEntry autoCapitalize="none" error={deleteError ?? undefined} />
            <View style={styles.sheetActions}>
              <View style={styles.flex}><Button label="Hủy" variant="secondary" onPress={closeDelete} /></View>
              <View style={styles.flex}><Button label="Xóa tài khoản" variant="danger" disabled={!password} loading={deleting} onPress={() => void confirmDelete()} /></View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { gap: 20, padding: 16 },
  avatarBlock: { alignItems: 'center', gap: 8 },
  muted: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  changePhoto: { paddingHorizontal: 16, paddingVertical: 8 },
  changePhotoText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.green.secondary },
  localeBlock: { gap: 8 },
  localeLabel: { fontFamily: font.medium, fontSize: 14, color: colors.gray.g04 },
  pills: { flexDirection: 'row', gap: 8 },
  pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100, backgroundColor: colors.gray.g01 },
  pillOn: { backgroundColor: colors.green.primary },
  pillText: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  pillTextOn: { fontFamily: font.semibold, color: colors.white },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { gap: 12, padding: 16, paddingBottom: 32, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: colors.white },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.black },
  sheetBody: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: '#33383D' },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  sheetActions: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  sourceRow: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.gray.g02 },
  sourceText: { fontFamily: font.medium, fontSize: 16, color: colors.black },
});
