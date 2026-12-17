import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Banner } from './Banner';
import { TextButton } from './TextButton';

const links = [
  { label: 'Chính sách quyền riêng tư', url: process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL },
  { label: 'Điều khoản sử dụng', url: process.env.EXPO_PUBLIC_TERMS_URL },
];

export function AccountPolicyLinks() {
  const [error, setError] = useState(false);
  const configured = links.flatMap(({ label, url }) => url ? [{ label, url }] : []);
  if (!configured.length) return null;

  return (
    <View>
      {configured.map(({ label, url }) => (
        <TextButton key={label} label={label} onPress={() => {
          setError(false);
          void Linking.openURL(url).catch(() => setError(true));
        }} />
      ))}
      {error ? <Banner message="Không thể mở liên kết. Vui lòng thử lại." /> : null}
    </View>
  );
}
