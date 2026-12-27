import {
  createRouter,
  createWebHistory,
} from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/',
      redirect: '/screen-sharing',
    },
    {
      path: '/screen-sharing',
      name: 'ScreenSharing',
      component: () => import('../views/ScreenSharingView.vue'),
    },
    {
      path: '/screen-sharing/create-channel',
      name: 'CreateScreenSharingChannel',
      component: () => import('../views/CreateScreenSharingChannelView.vue'),
      meta: { titleKey: 'create.title' },
    },
    {
      path: '/screen-sharing/join-channel',
      name: 'JoinScreenSharingChannel',
      component: () => import('../views/JoinScreenSharingChannelView.vue'),
      meta: { titleKey: 'join.title' },
    },
    {
      path: '/screen-sharing/public-channels',
      name: 'PublicScreenSharingChannels',
      component: () => import('../views/PublicChannelsView.vue'),
      meta: { titleKey: 'publicList.title' },
    },
    {
      path: '/screen-sharing/:channelId',
      name: 'ScreenSharingChannel',
      component: () => import('../views/ScreenSharingChannelView.vue'),
      props: true,
      // A link must not be able to choose the seat somebody takes: nothing after "?" counts.
      beforeEnter: (to) => (Object.keys(to.query).length > 0 ? { path: to.path, replace: true } : true),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: () => import('../views/NotFoundView.vue'),
      meta: { titleKey: 'notFound.title' },
    },
  ],
});

// Google Analytics reports every change of the address, and with the next one the address
// before it. So nothing is measured any more once this tab has been in a room.
router.beforeEach((to) => {
  if (to.name === 'ScreenSharingChannel' && process.env.VUE_APP_GA_ID) {
    (window as any)[`ga-disable-${process.env.VUE_APP_GA_ID}`] = true;
  }
});

// After a deploy an open tab may ask for a file that no longer exists.
router.onError((error, to) => {
  if (/loading (css )?chunk/i.test(String(error?.message))) {
    window.location.assign(to.fullPath);
  }
});

export default router;
