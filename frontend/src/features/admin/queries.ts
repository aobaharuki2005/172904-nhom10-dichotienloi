import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '@/api';

import { fetchAdminCategories, fetchAdminConfigs, fetchAdminFoods, fetchAdminTemplates, fetchAdminUnits, fetchAdminUsers } from './admin';

function useAdminEnabled() {
  return useSessionStore((s) => s.role === 'admin');
}

/** Hộp thoại trang Quản trị dùng khóa bắt đầu bằng `['admin', …]`. */
export function useAdminUsers(q?: string) {
  const enabled = useAdminEnabled();
  return useQuery({ queryKey: ['admin', 'users', q ?? ''], enabled, queryFn: () => fetchAdminUsers(q) });
}

export function useAdminConfigs() {
  const enabled = useAdminEnabled();
  return useQuery({ queryKey: ['admin', 'configs'], enabled, queryFn: fetchAdminConfigs });
}

export function useAdminCategories() {
  const enabled = useAdminEnabled();
  return useQuery({ queryKey: ['admin', 'categories'], enabled, queryFn: fetchAdminCategories });
}

export function useAdminUnits() {
  const enabled = useAdminEnabled();
  return useQuery({ queryKey: ['admin', 'units'], enabled, queryFn: fetchAdminUnits });
}

export function useAdminFoods() {
  const enabled = useAdminEnabled();
  return useQuery({ queryKey: ['admin', 'foods'], enabled, queryFn: fetchAdminFoods });
}

export function useAdminTemplates() {
  const enabled = useAdminEnabled();
  return useQuery({ queryKey: ['admin', 'templates'], enabled, queryFn: fetchAdminTemplates });
}
