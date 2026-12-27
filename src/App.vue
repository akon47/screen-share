<template>
  <app-header v-if="!inRoom"/>
  <router-view v-slot="{ Component, route }">
    <transition name="page" mode="out-in">
      <component :is="Component" :key="route.path"/>
    </transition>
  </router-view>
  <!-- Kept mounted (hidden) in a room: it holds the visit counter. -->
  <app-footer v-show="!inRoom"/>
  <app-overlays/>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import AppHeader from '@/components/common/AppHeader.vue';
import AppFooter from '@/components/common/AppFooter.vue';
import AppOverlays from '@/components/common/AppOverlays.vue';
import store from '@/store';

export default defineComponent({
  name: 'App',
  components: { AppHeader, AppFooter, AppOverlays },
  computed: {
    theme(): string {
      return store.getters['commonStore/getTheme'];
    },
    inRoom(): boolean {
      return this.$route.name === 'ScreenSharingChannel';
    },
    title(): string {
      const key = this.$route.meta.titleKey as string | undefined;
      const name = String(process.env.VUE_APP_TITLE);
      return key ? `${this.$t(key)} · ${name}` : name;
    },
  },
  watch: {
    theme: { immediate: true, handler: 'applyTheme' },
    title: { immediate: true, handler(value: string) { document.title = value; } },
    '$i18n.locale': { immediate: true, handler(value: string) { document.documentElement.lang = value; } },
  },
  methods: {
    applyTheme() {
      document.documentElement.className = this.theme;
      const color = this.theme === 'dark-theme' ? '#111418' : '#f2f4f7';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
    },
    // iOS lays the keyboard over the page and may scroll it; --app-height / --app-top
    // describe the part that is really visible.
    trackViewport() {
      const viewport = window.visualViewport;
      const root = document.documentElement;
      // Leave pinch-zoomed pages alone.
      if (!viewport || viewport.scale > 1.01) {
        return;
      }
      root.style.setProperty('--app-height', `${Math.round(viewport.height)}px`);
      root.style.setProperty('--app-top', `${Math.round(viewport.offsetTop)}px`);
    },
  },
  mounted() {
    this.trackViewport();
    window.visualViewport?.addEventListener('resize', this.trackViewport);
    window.visualViewport?.addEventListener('scroll', this.trackViewport);
  },
});
</script>

<style>
@import './css/reset.css';
@import './css/common.css';

.page-enter-active, .page-leave-active { transition: opacity .12s ease; }
.page-enter-from, .page-leave-to { opacity: 0; }
</style>
