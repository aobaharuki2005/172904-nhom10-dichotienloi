import { useState } from 'react';

import { AppHeader } from '@/components/AppHeader';
import { SpaceSheet } from '@/features/home/SpaceSheet';
import { useActiveSpace, useProfile, useUnreadCount } from '@/features/home/queries';

/** App Header gắn dữ liệu thật: không gian đang chọn, chấm chưa đọc, chữ cái avatar. */
export function TabHeader({ title }: { title: string }) {
  const { space } = useActiveSpace();
  const profile = useProfile();
  const unread = useUnreadCount();
  const [sheet, setSheet] = useState(false);
  return (
    <>
      <AppHeader
        title={title}
        spaceName={space ? (space.kind === 'personal' ? 'Cá nhân' : space.name) : undefined}
        initial={profile.data?.fullName?.trim().charAt(0).toUpperCase()}
        hasUnread={(unread.data ?? 0) > 0}
        onPressSpace={() => setSheet(true)}
      />
      <SpaceSheet visible={sheet} onClose={() => setSheet(false)} />
    </>
  );
}
