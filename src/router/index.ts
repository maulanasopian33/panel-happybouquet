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

export default router
