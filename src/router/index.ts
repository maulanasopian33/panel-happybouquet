import { createRouter, createWebHistory } from 'vue-router'
import DefaultLayout from '../layouts/DefaultLayout.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: DefaultLayout,
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('../views/DashboardView.vue'),
        },
        {
          path: '/customers',
          name: 'customers',
          component: () => import('../views/CustomerView.vue'),
        },
        {
          path: '/customers/:id',
          name: 'customer-detail',
          component: () => import('../views/CustomerDetailView.vue'),
        },
        {
          path: '/inventory',
          name: 'inventory',
          component: () => import('../views/InventoryView.vue'),
        },
        {
          path: '/products',
          name: 'products',
          component: () => import('../views/ProductListView.vue'),
        },
        {
          path: '/products/create',
          name: 'product-create',
          component: () => import('../views/ProductFormView.vue'),
        },
        {
          path: '/products/:id',
          name: 'product-detail',
          component: () => import('../views/ProductDetailView.vue'),
        },
        {
          path: '/promos',
          name: 'promos',
          component: () => import('../views/PromoListView.vue'),
        },
        {
          path: '/users',
          name: 'users',
          component: () => import('../views/UserView.vue'),
        },
        {
          path: '/financial',
          name: 'financial',
          component: () => import('../views/FinanceView.vue'),
        },
        {
          path: '/financial/ledger',
          name: 'financial-ledger',
          component: () => import('../views/TransactionLedgerView.vue'),
        },
        {
          path: '/orders',
          name: 'orders',
          component: () => import('../views/OrderListView.vue'),
        },
        {
          path: '/orders/create',
          name: 'order-create',
          component: () => import('../views/OrderFormView.vue'),
        },
        {
          path: '/orders/:id',
          name: 'order-detail',
          component: () => import('../views/OrderDetailView.vue'),
        },
        {
          path: '/categories',
          name: 'categories',
          component: () => import('../views/CategoryView.vue'),
        },
        {
          path: '/banners',
          name: 'banners',
          component: () => import('../views/BannerView.vue'),
        },
        {
          path: '/channels',
          name: 'channels',
          component: () => import('../views/OrderChannelView.vue'),
        },
        {
          path: '/admin/tiktok-settings',
          name: 'tiktok-settings',
          component: () => import('../views/admin/TikTokSettingView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/post-tiktok',
          name: 'post-tiktok',
          component: () => import('../views/user/TikTokPostView.vue'),
        },
      ],
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
  ],
})

router.beforeEach((to, from, next) => {
  if (to.meta.requiresAdmin) {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.role === 'admin' || user.role === 'Super Admin' || user.role === 'Admin') {
          next();
          return;
        }
      } catch (e) {
        // ignore
      }
    }
    // Redirect or block if not admin
    alert('Access denied. Admin only.');
    next({ name: 'dashboard' });
  } else {
    next();
  }
});

export default router
