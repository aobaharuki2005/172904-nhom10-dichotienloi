import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { BottomCtaBar } from '@/components/BottomCtaBar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { SubHeader } from '@/components/SubHeader';
import { classifyGroupError, formatInviteCode, groupErrorMessage, isValidInviteCode, normalizeInviteCode, previewJoin, GROUP_MSG } from '@/features/groups/groups';
import { useFamilySpace } from '@/features/groups/queries';
import { colors } from '@/theme/colors';
import { font } from '@/theme/typography';

/** UC06 · B3 Nhập mã mời: 8 ký tự hợp lệ (BR06), xem trước nhóm bằng dryRun rồi sang màn xác nhận. */
export default function GroupJoin() {
  const params = useLocalSearchParams<{ code?: string }>();
  const { family } = useFamilySpace();
  const [value, setValue] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.code) setValue(formatInviteCode(params.code));
  }, [params.code]);

  function onChange(text: string) {
    const raw = normalizeInviteCode(text).slice(0, 8);
    setValue(raw.length > 4 ? `${raw.slice(0, 4)} ${raw.slice(4)}` : raw);
    setFieldError(null);
    setBanner(null);
  }

  async function next() {
    if (loading) return;
    if (!isValidInviteCode(value)) {
      setFieldError(GROUP_MSG.invalidCode);
      return;
    }
    setLoading(true);
    setBanner(null);
    try {
      const preview = await previewJoin(value);
      router.push({
        pathname: '/group-join-confirm',
        params: { code: normalizeInviteCode(value), name: preview.name, leader: preview.leaderName, count: String(preview.memberCount), max: String(preview.maxMembers) },
      });
    } catch (e) {
      const kind = classifyGroupError(e);
      const message = groupErrorMessage(e, { currentGroupName: family?.name });
      if (kind === 'invalidCode') setFieldError(message);
      else setBanner(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <SubHeader title="Tham gia nhóm" />
      <View style={styles.content}>
        <Text style={styles.intro}>Nhập mã mời 8 ký tự hoặc quét mã QR mà trưởng nhóm gửi cho bạn.</Text>
        {banner ? <Banner message={banner} /> : null}
        <Field label="Mã mời *" value={value} onChangeText={onChange} autoCapitalize="characters" autoCorrect={false} error={fieldError ?? undefined} hint="8 ký tự, không gồm 0, O, 1, I" />
        <View style={styles.divider}>
          <View style={styles.line} />
          <Text style={styles.or}>hoặc</Text>
          <View style={styles.line} />
        </View>
        <Button label="Quét mã QR" variant="secondary" style={styles.scan} onPress={() => router.push('/group-scan')} />
      </View>
      <BottomCtaBar>
        <Button label="Tiếp tục" disabled={!value.trim()} loading={loading} onPress={() => void next()} />
      </BottomCtaBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flex: 1, gap: 16, padding: 16 },
  intro: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.gray.g04 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: colors.gray.g02 },
  or: { fontFamily: font.regular, fontSize: 13, color: colors.gray.g04 },
  scan: { backgroundColor: colors.gray.g01 },
});
