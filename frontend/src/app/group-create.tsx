import { useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Schemas } from '@/api';
import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { SubHeader } from '@/components/SubHeader';
import { api } from '@/api';
import { uploadAvatar, validateAvatar, type PickedImage } from '@/features/account/media';
import { createGroup, GROUP_MSG, groupErrorMessage, validateGroupName } from '@/features/groups/groups';
import { useFamilySpace } from '@/features/groups/queries';
import { useSpaceStore } from '@/state/space';
import { useToastStore } from '@/state/toast';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC05 · B2 Tạo nhóm: tên 3–50 ký tự, ảnh không bắt buộc, sao chép dữ liệu cá nhân mặc định không chọn (BR04). */
export default function GroupCreate() {
  const queryClient = useQueryClient();
  const { family } = useFamilySpace();
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [copy, setCopy] = useState({ lists: false, lots: false, recipes: false });
  const [image, setImage] = useState<PickedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function pickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const picked: PickedImage = { uri: asset.uri, mimeType: asset.mimeType, fileSize: asset.fileSize };
    const invalid = validateAvatar(picked);
    if (invalid) setError(invalid.replace('Ảnh đại diện', 'Ảnh nhóm'));
    else {
      setError(null);
      setImage(picked);
    }
  }

  async function submit() {
    const invalid = validateGroupName(name);
    setNameError(invalid);
    if (invalid || saving) return;
    setSaving(true);
    setError(null);
    try {
      const group = await createGroup({ name: name.trim(), copyPersonalData: copy });
      if (image) {
        try {
          const objectId = await uploadAvatar(group.id, image, 'space');
          const brief = await api.get<Schemas['SpaceDetail']>(`/spaces/${group.id}`);
          await api.request({ method: 'PATCH', path: `/spaces/${group.id}`, body: { avatarObjectId: objectId }, ifMatch: brief.data.version });
        } catch {
          // Ảnh nhóm không bắt buộc: nhóm đã tạo xong, có thể đặt lại sau.
        }
      }
      await queryClient.invalidateQueries({ queryKey: ['spaces'] });
      useSpaceStore.getState().setSpaceId(group.id);
      useToastStore.getState().show(GROUP_MSG.saved);
      router.replace('/group');
    } catch (e) {
      setError(groupErrorMessage(e, { currentGroupName: family?.name }));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.screen}>
      <SubHeader title="Tạo nhóm" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? <Banner message={error} /> : null}
        <View style={styles.photoBlock}>
          <View style={styles.photo}>{image ? <Image accessibilityLabel="Ảnh nhóm" source={{ uri: image.uri }} style={styles.photoImage} /> : <Icon name="image" size={24} />}</View>
          <Pressable accessibilityRole="button" accessibilityLabel="Chọn ảnh nhóm" onPress={() => void pickImage()}>
            <Text style={styles.photoText}>Chọn ảnh nhóm (không bắt buộc)</Text>
          </Pressable>
        </View>
        <Field label="Tên nhóm *" value={name} onChangeText={(v) => { setName(v); setNameError(null); }} error={nameError ?? undefined} hint="3–50 ký tự" maxLength={60} />
        <View style={styles.copyBlock}>
          <Text style={styles.copyTitle}>Sao chép dữ liệu cá nhân sang nhóm</Text>
          <Text style={styles.copyHint}>Chọn phần muốn sao chép; mặc định không chọn (BR04).</Text>
          <Checkbox label="Danh sách mua sắm" checked={copy.lists} onChange={(v) => setCopy((c) => ({ ...c, lists: v }))} />
          <Checkbox label="Tủ lạnh" checked={copy.lots} onChange={(v) => setCopy((c) => ({ ...c, lots: v }))} />
          <Checkbox label="Công thức" checked={copy.recipes} onChange={(v) => setCopy((c) => ({ ...c, recipes: v }))} />
        </View>
        <Text style={styles.role}>Bạn sẽ là trưởng nhóm và có thể mời tối đa 9 người khác.</Text>
      </ScrollView>
      <BottomCtaBar>
        <Button label="Tạo nhóm" loading={saving} onPress={() => void submit()} />
      </BottomCtaBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { gap: 20, padding: 16 },
  photoBlock: { alignItems: 'center', gap: 8 },
  photo: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.gray.g02 },
  photoImage: { width: 72, height: 72 },
  photoText: { paddingVertical: 8, fontFamily: font.semibold, fontSize: 14, color: colors.green.secondary },
  copyBlock: { gap: 12 },
  copyTitle: { fontFamily: font.semibold, fontSize: 15, lineHeight: 18, color: colors.black },
  copyHint: { marginTop: -8, fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.gray.g04 },
  role: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.gray.g04 },
});
