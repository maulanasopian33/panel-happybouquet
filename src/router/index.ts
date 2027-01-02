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
          path: '/products/:slug',
          name: 'product-detail',
          component: () => import('../views/product/ProductFormView.vue'),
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
          path: '/orders/:id(HB-[0-9]{6}-[0-9]{4})',
          name: 'public-order',
          component: () => import('../views/order/PublicOrderDetail.vue'),
        },
        {
          path: '/orders/:id([0-9]+)',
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
        {
          path: '/financial/tax-preparation',
          name: 'financial-tax-preparation',
          component: () => import('../views/finance/TaxPreparationView.vue'),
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
          path: '/media',
          name: 'media',
          component: () => import('../views/media/MediaLibraryView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/media-creator',
          name: 'media-creator',
          component: () => import('../views/media-creator/ProjectListView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/media-creator/templates',
          name: 'media-creator-templates',
          component: () => import('../views/media-creator/TemplateListView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/media-creator/templates/new',
          name: 'media-creator-template-create',
          component: () => import('../views/media-creator/TemplateFormView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/media-creator/templates/:id/edit',
          name: 'media-creator-template-edit',
          component: () => import('../views/media-creator/TemplateFormView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/media-creator/new',
          name: 'media-creator-project-create',
          component: () => import('../views/media-creator/ProjectWorkspaceView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/media-creator/:id',
          name: 'media-creator-project',
          component: () => import('../views/media-creator/ProjectWorkspaceView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/channels',
          name: 'channels',
          component: () => import('../views/channel/OrderChannelView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/status-toko',
          name: 'site-status',
          component: () => import('../views/settings/SiteStatusView.vue'),
          meta: { requiresAdmin: true, siteAdmin: true }
        },
        {
          path: '/settings',
          name: 'store-settings',
          component: () => import('../views/settings/StoreSettingView.vue'),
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
          path: '/admin/analytics/traffic',
          name: 'analytics-traffic',
          component: () => import('../views/analytics/AnalyticsTrafficView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/admin/analytics/conversion',
          name: 'analytics-conversion',
          component: () => import('../views/analytics/AnalyticsConversionView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/admin/analytics/performance',
          name: 'analytics-performance',
          component: () => import('../views/analytics/AnalyticsPerformanceView.vue'),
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
        {
          path: '/cache',
          name: 'cache',
          component: () => import('../views/cache/CacheManagementView.vue'),
          meta: { requiresAdmin: true }
        },

        // ==========================================
        // INTEGRASI (Admin Only)
        // ==========================================
        {
          path: '/ai',
          name: 'ai-integration',
          component: () => import('../views/settings/AiIntegrationView.vue'),
          meta: { requiresAdmin: true }
        },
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

        // ==========================================
        // GOOGLE BUSINESS PROFILE
        // ==========================================
        {
          path: '/google-business',
          name: 'google-business',
          component: () => import('../views/settings/GoogleBusinessSettingView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/google-business/products',
          name: 'gbp-products',
          component: () => import('../views/google-business/GoogleBusinessProductsView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/google-business/locations',
          name: 'gbp-locations',
          component: () => import('../views/google-business/GoogleBusinessLocationsView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/google-business/reviews',
          name: 'gbp-reviews',
          component: () => import('../views/google-business/GoogleBusinessReviewsView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/google-business/posts',
          name: 'gbp-posts',
          component: () => import('../views/google-business/GoogleBusinessPostsView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/google-business/photos',
          name: 'gbp-photos',
          component: () => import('../views/google-business/GoogleBusinessPhotosView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/google-business/performance',
          name: 'gbp-performance',
          component: () => import('../views/google-business/GoogleBusinessPerformanceView.vue'),
          meta: { requiresAdmin: true }
        },
        {
          path: '/google-business/map',
          name: 'gbp-map',
          component: () => import('../views/google-business/GoogleBusinessMapView.vue'),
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

setupRouteGuards(router)

export default router
