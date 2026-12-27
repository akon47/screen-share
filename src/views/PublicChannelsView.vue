<template>
  <main class="page">
    <div class="head">
      <h1 class="page-title">{{ $t('publicList.title') }}</h1>
      <button type="button" class="icon-btn" :class="{ busy: isLoading }" :disabled="isLoading" :aria-label="$t('publicList.refresh')"
              :title="$t('publicList.refresh')" @click="load()">
        <app-icon name="refresh"/>
      </button>
    </div>

    <div v-if="!loaded" class="state"><loading-spinner/></div>

    <div v-else-if="failed" class="state">
      <p>{{ $t('common.requestFailed') }}</p>
      <button type="button" class="btn" @click="load()">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="channels.length === 0" class="state">
      <span class="state-icon"><app-icon name="monitor"/></span>
      <p>{{ $t('publicList.empty') }}</p>
      <router-link v-if="canShare" class="btn primary" to="/screen-sharing/create-channel">{{ $t('publicList.goCreate') }}</router-link>
    </div>

    <ul v-else class="rooms">
      <li v-for="channel in channels" :key="channel.channelId">
        <router-link class="card room" :to="`/screen-sharing/${channel.channelId}`">
          <span class="info">
            <strong>{{ channel.title || $t('publicList.untitled') }}</strong>
            <small>
              {{ $t('publicList.viewers', { count: channel.userCount }) }}<template v-if="channel.hasPassword"> · {{ $t('publicList.locked') }}</template>
            </small>
          </span>
          <span class="enter">{{ $t('publicList.join') }}</span>
        </router-link>
      </li>
    </ul>
  </main>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { getPublicChannels } from '@/api/sharing';
import { PublicChannelDto } from '@/api/models/sharing.dtos';
import AppIcon from '@/components/common/AppIcon.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { canCaptureScreen } from '@/utils/device';

const REFRESH_INTERVAL_MS = 10000;

export default defineComponent({
  name: 'PublicChannelsView',
  components: { AppIcon, LoadingSpinner },
  data() {
    return {
      channels: [] as PublicChannelDto[],
      isLoading: false,
      loaded: false,
      failed: false,
      timer: 0,
      canShare: canCaptureScreen(),
    };
  },
  methods: {
    async load(quiet = false) {
      if (quiet && document.hidden) {
        return;
      }
      this.isLoading = !quiet;
      try {
        const response = await getPublicChannels();
        this.channels = response.data ?? [];
        this.failed = false;
      } catch {
        // A failed background refresh keeps the list that is already there.
        this.failed = !quiet || this.channels.length === 0;
      } finally {
        this.isLoading = false;
        this.loaded = true;
      }
    },
  },
  mounted() {
    this.load();
    this.timer = window.setInterval(() => this.load(true), REFRESH_INTERVAL_MS);
  },
  unmounted() {
    window.clearInterval(this.timer);
  },
});
</script>

<style scoped>
.head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.head .icon-btn { margin-right: -10px; }
.busy .app-icon { animation: turn .8s linear infinite; }
@keyframes turn { to { transform: rotate(360deg); } }

.state { display: grid; justify-items: center; gap: 16px; padding: 64px 0; color: var(--text-2); text-align: center; }
.state-icon { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 22px; background: var(--surface); color: var(--text-3); }

.rooms { display: grid; gap: 12px; margin-top: 20px; padding: 0; list-style: none; }
.room { display: flex; align-items: center; gap: 16px; padding: 18px 20px; color: var(--text); }
.info { flex: 1; min-width: 0; display: grid; gap: 4px; }
.info strong { overflow: hidden; font-size: 17px; line-height: 24px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.info small { color: var(--text-3); font-size: 14px; line-height: 20px; }
.enter { flex: none; padding: 9px 16px; border-radius: 12px; background: var(--accent-soft); color: var(--accent-text); font-size: 15px; line-height: 22px; font-weight: 600; }

@media (hover: hover) {
  .room:hover .enter { background: var(--accent); color: #fff; }
}
</style>
