import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useLoadingOverlay } from '@/composables/useLoadingOverlay';

export function setupRouteGuards(
  router: ReturnType<typeof import('vue-router')['createRouter']>
) {
  const loadingOverlay = useLoadingOverlay();

  router.beforeEach(async (to, from, next) => {
    loadingOverlay.show('Memuat halaman...');

    const authStore = useAuthStore();

    const isAuthRoute = to.name === 'login';

    if (!authStore.isLoggedIn) {
      if (isAuthRoute) {
        return next();
      }
      loadingOverlay.hide();
      return next({ name: 'login' });
    }

    if (isAuthRoute) {
      loadingOverlay.hide();
      return next({ name: 'dashboard' });
    }

    if (to.meta.requiresAdmin) {
      const verifiedUser = await authStore.verifySession();
      if (!verifiedUser) {
        loadingOverlay.hide();
        alert('Sesi Anda telah berakhir. Silakan login kembali.');
        return next({ name: 'login' });
      }

      const role = verifiedUser.role.toLowerCase();
      if (to.meta.siteAdmin && !['admin', 'super_admin'].includes(role)) {
        loadingOverlay.hide()
        return next({ name: 'dashboard' })
      }
      const allowedRoles = ['admin', 'super_admin', 'super admin', 'staff'];
      if (!allowedRoles.includes(role)) {
        loadingOverlay.hide();
        alert('Akses ditolak. Halaman ini hanya untuk Administrator/Staf.');
        return next({ name: 'dashboard' });
      }
    }

    next();
  });

  router.afterEach(() => {
    loadingOverlay.hide(300);
  });
}
