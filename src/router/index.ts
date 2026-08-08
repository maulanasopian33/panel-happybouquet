import { createRouter, createWebHistory } from 'vue-router'
import DefaultLayout from '../layouts/DefaultLayout.vue'
import { setupRouteGuards } from './guards'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: DefaultLayout,
      children: [
        // ==========================================
        // DASHBOARD
        // ==========================================
        {
          path: '',
          name: 'dashboard',
          component: () => import('../views/dashboard/DashboardView.vue'),
        },

        // ==========================================
        // KATALOG
        // ==========================================
        {
          path: '/products',
          name: 'products',
          component: () => import('../views/product/ProductListView.vue'),
        },
        {
          path: '/products/create',
          name: 'product-create',
          component: () => import('../views/product/ProductFormView.vue'),
        },
        {
          path: '/products/:id',
          name: 'product-detail',
          component: () => import('../views/product/ProductDetailView.vue'),
        },
        {
          path: '/categories',
          name: 'categories',
          component: () => import('../views/category/CategoryView.vue'),
        },
        {
          path: '/inventory',
          name: 'inventory',
          component: () => import('../views/inventory/InventoryView.vue'),
          meta: { requiresAdmin: true }
        },

        // ==========================================
        // PENJUALAN
        // ==========================================
        {
          path: '/orders',
          name: 'orders',
          component: () => import('../views/order/OrderListView.vue'),
        },
        {
          path: '/orders/create',
          name: 'order-create',
          component: () => import('../views/order/OrderFormView.vue'),
        },
        {
          path: '/orders/:id',
          name: 'order-detail',
          component: () => import('../views/order/OrderDetailView.vue'),
        },
        {
          path: '/customers',
          name: 'customers',
          component: () => import('../views/customer/CustomerView.vue'),
        },
        {
          path: '/customers/:id',
          name: 'customer-detail',
          component: () => import('../views/customer/CustomerDetailView.vue'),
        },
        {
          path: '/invoice',
          name: 'invoice',
          component: () => import('../views/invoice/InvoiceListView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/admin/resellers',
          name: 'resellers',
          component: () => import('../views/reseller/ResellerAdminView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/promos',
          name: 'promos',
          component: () => import('../views/promo/PromoListView.vue'),
          meta: { requiresAdmin: true }
        },

        // ==========================================
        // KEUANGAN (Admin Only)
        // ==========================================
        {
          path: '/financial',
          name: 'financial',
          component: () => import('../views/finance/FinanceView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/financial/ledger',
          name: 'financial-ledger',
          component: () => import('../views/finance/TransactionLedgerView.vue'),
          meta: { requiresAdmin: true }
        },

        // ==========================================
        // PENGATURAN (Admin Only)
        // ==========================================
        {
          path: '/banners',
          name: 'banners',
          component: () => import('../views/banner/BannerView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/channels',
          name: 'channels',
          component: () => import('../views/channel/OrderChannelView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/users',
          name: 'users',
          component: () => import('../views/staff/UserView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/admin/analytics',
          name: 'analytics',
          component: () => import('../views/analytics/AnalyticsView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/notifications',
          name: 'notifications',
          component: () => import('../views/notification/NotificationView.vue'),
        },
        {
          path: '/logs',
          name: 'logs',
          component: () => import('../views/logs/LogsAdminView.vue'),
          meta: { requiresAdmin: true }
        },

        // ==========================================
        // INTEGRASI (Admin Only)
        // ==========================================
        {
          path: '/post-tiktok',
          name: 'post-tiktok',
          component: () => import('../views/user/TikTokPostView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/admin/tiktok-settings',
          name: 'tiktok-settings',
          component: () => import('../views/settings/TikTokSettingView.vue'),
          meta: { requiresAdmin: true }
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/auth/LoginView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

router.beforeEach(setupRouteGuards)

export default router

