import {
  createRouter,
  createWebHistory,
} from 'vue-router';
import { saveRoomSession } from '@/utils/roomSession';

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
      // Addresses from before the token moved out of the URL still work once.
      beforeEnter: (to) => {
        const { hostToken, guestToken } = to.query;
        const token = hostToken || guestToken;
        if (typeof token !== 'string') {
          return true;
        }
        saveRoomSession(String(to.params.channelId), { role: hostToken ? 'host' : 'guest', token });
        return { path: to.path, replace: true };
      },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: () => import('../views/NotFoundView.vue'),
      meta: { titleKey: 'notFound.title' },
    },
  ],
});

// After a deploy an open tab may ask for a file that no longer exists.
router.onError((error, to) => {
  if (/loading (css )?chunk/i.test(String(error?.message))) {
    window.location.assign(to.fullPath);
  }
});

export default router;
