<template>
  <header class="app-header">
    <router-link class="brand" to="/">
      <brand-mark/>
      <span>Screen Share</span>
    </router-link>
    <div class="tools">
      <button type="button" class="lang" :lang="otherLocale" @click="toggleLocale">{{ otherLocale === 'ko' ? '한국어' : 'English' }}</button>
      <button type="button" class="icon-btn" :aria-label="$t(isDarkTheme ? 'common.lightTheme' : 'common.darkTheme')"
              :title="$t(isDarkTheme ? 'common.lightTheme' : 'common.darkTheme')" @click="toggleTheme">
        <app-icon :name="isDarkTheme ? 'sun' : 'moon'"/>
      </button>
    </div>
  </header>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import store from '@/store';
import { setLocale } from '@/i18n';
import AppIcon from '@/components/common/AppIcon.vue';
import BrandMark from '@/components/common/BrandMark.vue';

export default defineComponent({
  name: 'AppHeader',
  components: { AppIcon, BrandMark },
  computed: {
    isDarkTheme(): boolean {
      return store.getters['commonStore/isDarkTheme'];
    },
    // The language you can switch to, written in that language.
    otherLocale(): 'ko' | 'en' {
      return this.$i18n.locale === 'ko' ? 'en' : 'ko';
    },
  },
  methods: {
    toggleTheme() {
      store.dispatch('commonStore/toggleTheme');
    },
    toggleLocale() {
      setLocale(this.otherLocale);
    },
  },
});
</script>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: calc(8px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 8px calc(20px + env(safe-area-inset-left));
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  color: var(--text);
  font-size: 18px;
  line-height: 26px;
  font-weight: 700;
  white-space: nowrap;
}

.tools { display: flex; align-items: center; gap: 4px; }

.lang {
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--text-2);
  font-size: 15px;
  line-height: 22px;
  font-weight: 500;
}

@media (hover: hover) {
  .lang:hover, .tools .icon-btn:hover { background: var(--surface-3); }
}

@media (max-width: 480px) {
  .app-header { padding-left: 16px; padding-right: 8px; }
}
</style>
