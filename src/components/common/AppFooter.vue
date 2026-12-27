<template>
  <footer class="app-footer">
    <a href="https://github.com/akon47/screen-share" target="_blank" rel="noopener">GitHub</a>
    <img v-if="counterVisible" src="https://counter.kimhwan.com?key=screenshare.kimhwan.kr" height="20" alt="" @error="counterVisible = false"/>
  </footer>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'AppFooter',
  data() {
    return { counterVisible: true };
  },
});
</script>

<style scoped>
.app-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 16px calc(16px + env(safe-area-inset-bottom));
}

.app-footer a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 8px;
  color: var(--text-3);
  font-size: 14px;
  line-height: 20px;
}

.app-footer img { display: block; height: 20px; }
</style>
