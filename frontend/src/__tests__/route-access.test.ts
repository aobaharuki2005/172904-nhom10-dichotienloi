import fs from 'node:fs';
import path from 'node:path';

import { ADMIN_ROUTES, PUBLIC_ROUTES, SHARED_ROUTES, USER_ROUTES } from '@/features/auth/routeAccess';

const appDir = path.join(__dirname, '..', 'app');

describe('BR23 · phân quyền màn hình', () => {
  const all = [...PUBLIC_ROUTES, ...SHARED_ROUTES, ...USER_ROUTES, ...ADMIN_ROUTES] as string[];

  it('mỗi màn trong src/app thuộc đúng một nhóm truy cập', () => {
    const files = fs
      .readdirSync(appDir)
      .filter((f) => f !== '_layout.tsx' && f !== '+not-found.tsx')
      .map((f) => f.replace(/\.tsx$/, ''))
      .sort();
    expect(files).toEqual([...all].sort());
    expect(new Set(all).size).toBe(all.length);
  });

  it('màn Quản trị chỉ có trong nhóm quản trị; Thống kê, nhóm, hộp thư không dành cho quản trị viên', () => {
    expect(ADMIN_ROUTES).toEqual(['admin']);
    for (const r of ['statistics', 'inbox', 'group', '(app)', 'recipe-form', 'cook']) {
      expect((USER_ROUTES as readonly string[]).includes(r)).toBe(true);
    }
    expect((SHARED_ROUTES as readonly string[]).includes('admin')).toBe(false);
  });
});
