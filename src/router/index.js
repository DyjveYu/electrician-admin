import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTestToolsStore } from '@/stores/testTools'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/Login.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/',
      name: 'Layout',
      component: () => import('@/layout/index.vue'),
      redirect: '/dashboard',
      meta: { requiresAuth: true },
      children: [
        {
          path: '/home-information/electrician-home',
          name: 'ElectricianHome',
          component: () => import('@/views/ElectricianHome.vue'),
          meta: { title: '电工之家', icon: 'Document' }
        },
        {
          path: '/home-information/safety-knowledge',
          name: 'SafetyKnowledge',
          component: () => import('@/views/SafetyKnowledge.vue'),
          meta: { title: '用电安全知识', icon: 'Document' }
        },
        {
          path: '/home-information/ads',
          name: 'ContentAds',
          component: () => import('@/views/ContentAds.vue'),
          meta: { title: '广告维护', icon: 'Document' }
        },
        {
          path: '/visit-statistics/details',
          name: 'VisitDetails',
          component: () => import('@/views/VisitDetails.vue'),
          meta: { title: '访问明细' }
        },
        {
          path: '/visit-statistics/daily',
          name: 'VisitDaily',
          component: () => import('@/views/VisitDaily.vue'),
          meta: { title: '日访问统计' }
        },
        {
          path: '/visit-statistics/regions',
          name: 'VisitRegions',
          component: () => import('@/views/VisitRegions.vue'),
          meta: { title: '地域分析' }
        },
        {
          path: '/dashboard',
          name: 'Dashboard',
          component: () => import('@/views/Dashboard.vue'),
          meta: { title: '仪表盘', icon: 'DataBoard' }
        },
        {
          path: '/admins/wechat-id',
          name: 'WechatIdEditor',
          component: () => import('@/views/WechatIdEditor.vue'),
          meta: { title: '微信ID修改', requiresTestTools: true }
        },
        {
          path: '/admins',
          name: 'Admins',
          component: () => import('@/views/Admins.vue'),
          meta: { title: '管理员中心', icon: 'UserFilled' }
        },
        {
          path: '/users',
          name: 'Users',
          component: () => import('@/views/Users.vue'),
          meta: { title: '用户管理', icon: 'User' }
        },
        {
          path: '/electricians',
          name: 'Electricians',
          component: () => import('@/views/Electricians.vue'),
          meta: { title: '电工管理', icon: 'Tools' }
        },
        {
          path: '/electricians/region-stats',
          name: 'ElectricianRegionStats',
          component: () => import('@/views/ElectricianRegionStats.vue'),
          meta: { title: '统计概览' }
        },
        {
          path: '/electricians/region-changes',
          name: 'ElectricianRegionChanges',
          component: () => import('@/views/ElectricianRegionChanges.vue'),
          meta: { title: '区域变更审核' }
        },
        {
          path: '/orders',
          name: 'Orders',
          component: () => import('@/views/Orders.vue'),
          meta: { title: '工单管理', icon: 'Document' }
        },
        {
          path: '/orders/non-five-star',
          name: 'NonFiveStarOrders',
          component: () => import('@/views/NonFiveStarOrders.vue'),
          meta: { title: '非五星订单', icon: 'Star' }
        },
        {
          path: '/enterprises',
          name: 'Enterprises',
          component: () => import('@/views/Enterprises.vue'),
          meta: { title: '企业用户管理', icon: 'OfficeBuilding' }
        },
        {
          path: '/partners',
          name: 'Partners',
          component: () => import('@/views/Partners.vue'),
          meta: { title: '合作伙伴管理', icon: 'Connection' }
        },
        {
          path: '/partners/:id/stats',
          name: 'PartnerStats',
          component: () => import('@/views/PartnerStats.vue'),
          meta: { title: '合作伙伴统计', hidden: true }
        },
        {
          path: '/referrers',
          name: 'Referrers',
          component: () => import('@/views/Referrers.vue'),
          meta: { title: '推荐达人管理', icon: 'Star' }
        },
        {
          path: '/referrer-applications',
          name: 'ReferrerApplications',
          component: () => import('@/views/ReferrerApplications.vue'),
          meta: { title: '推荐达人申请审核', icon: 'Checked' }
        },
        {
          path: '/home-information/notices',
          name: 'Messages',
          component: () => import('@/views/Messages.vue'),
          meta: { title: '信息栏通知', icon: 'Bell' }
        },
        { path: '/messages', redirect: '/home-information/notices' },
        {
          path: '/deposits',
          name: 'Deposits',
          component: () => import('@/views/Deposits.vue'),
          meta: { title: '押金管理', icon: 'Wallet' }
        },
        {
          path: '/system/platform-fees',
          name: 'PlatformFeeSettings',
          component: () => import('@/views/PlatformFeeSettings.vue'),
          meta: { title: '抽成配置管理' }
        },
        {
          path: '/system/time-period-fees',
          name: 'SystemTimePeriodFees',
          component: () => import('@/views/SystemTimePeriodFees.vue'),
          meta: { title: '时段计费配置', icon: 'Clock' }
        }
      ]
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: () => import('@/views/404.vue')
    }
  ]
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  
  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    next('/login')
  } else if (to.meta.requiresTestTools) {
    const enabled = await useTestToolsStore().refresh()
    next(!authStore.isLoggedIn ? '/login' : enabled ? undefined : '/admins')
  } else if (to.path === '/login' && authStore.isLoggedIn) {
    next('/')
  } else {
    next()
  }
})

export default router
