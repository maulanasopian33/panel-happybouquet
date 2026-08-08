import { useAuthStore } from '@/stores/auth.store';

export function usePermission() {
  const store = useAuthStore();

  const hasRole = (roles: string | string[]): boolean => {
    if (!store.user) return false;
    const userRole = store.user.role.toLowerCase();
    const roleList = Array.isArray(roles) 
      ? roles.map((r) => r.toLowerCase()) 
      : [roles.toLowerCase()];
    return roleList.includes(userRole);
  };

  return {
    hasRole,
    isAdmin: store.isAdmin
  };
}
