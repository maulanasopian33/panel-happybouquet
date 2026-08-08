import { storeToRefs } from 'pinia';
import { useAuthStore } from '@/stores/auth.store';

export function useAuth() {
  const store = useAuthStore();
  const { user, loading, error, isLoggedIn, isAdmin } = storeToRefs(store);

  return {
    user,
    loading,
    error,
    isLoggedIn,
    isAdmin,
    login: store.login.bind(store),
    logout: store.logout.bind(store),
    verifySession: store.verifySession.bind(store),
    clearSession: store.clearSession.bind(store)
  };
}
