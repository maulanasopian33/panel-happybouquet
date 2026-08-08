import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

export async function setupRouteGuards(
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
  next: NavigationGuardNext
) {
  const authStore = useAuthStore();

  // Route register publik dihapus (pembuatan akun staf via /users), hanya /login
  const isAuthRoute = to.name === 'login'

  // 1. If not logged in, force to login page unless it's login/register
  if (!authStore.isLoggedIn) {
    if (isAuthRoute) {
      return next();
    }
    return next({ name: 'login' });
  }

  // 2. If logged in and trying to access login/register, redirect to dashboard
  if (isAuthRoute) {
    return next({ name: 'dashboard' });
  }

  // 3. For admin-only/requiresAdmin routes, verify session with backend
  if (to.meta.requiresAdmin) {
    const verifiedUser = await authStore.verifySession();
    if (!verifiedUser) {
      alert('Sesi Anda telah berakhir. Silakan login kembali.');
      return next({ name: 'login' });
    }

    const role = verifiedUser.role.toLowerCase();
    const allowedRoles = ['admin', 'super_admin', 'super admin', 'staff'];
    if (allowedRoles.includes(role)) {
      return next();
    }

    alert('Akses ditolak. Halaman ini hanya untuk Administrator/Staf.');
    return next({ name: 'dashboard' });
  }

  // 4. Default: allow access
  next();
}
