import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { api } from '@/api';
import AdminAuditLogs from '@/app/admin/audit-logs';

jest.mock('@/api', () => ({
  api: { request: jest.fn() },
  useSessionStore: (select: (state: { role: string }) => unknown) => select({ role: 'admin' }),
}));
jest.mock('@/components/SubHeader', () => ({ SubHeader: () => null }));

it('shows readable actor and account changes, with identifier fallback for older logs', async () => {
  const base = { createdAt: '2026-12-15T00:00:00Z', entityId: 'user-id' };
  jest.mocked(api.request).mockResolvedValue({ status: 200, data: { items: [
    {
      ...base, id: 'latest', actorId: 'actor-id', actorName: 'Nguyễn An', action: 'user.update',
      oldValue: { email: 'test@example.com', system_role: 'user', status: 'active' },
      newValue: { systemRole: 'admin', status: 'disabled', lockReason: 'Tài khoản thử' },
    },
    {
      ...base, id: 'older', actorId: 'former-admin', action: 'catalog.PUT',
      oldValue: { name: 'Rau cải' }, newValue: { name: 'Cải xanh' },
    },
  ] } });

  await render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}>
      <AdminAuditLogs />
    </QueryClientProvider>,
  );

  expect(await screen.findByText('Người thao tác: Nguyễn An')).toBeTruthy();
  expect(screen.getByText('Tài khoản: test@example.com')).toBeTruthy();
  expect(screen.getByText('Người dùng → Quản trị viên')).toBeTruthy();
  expect(screen.getByText('Đang hoạt động → Đã khóa')).toBeTruthy();
  expect(screen.getByText('— → Tài khoản thử')).toBeTruthy();
  expect(screen.getByText('Người thao tác: former-admin')).toBeTruthy();
  expect(screen.getByText('Cập nhật mục danh mục')).toBeTruthy();
  expect(screen.getByText('Đối tượng: Cải xanh')).toBeTruthy();
});
