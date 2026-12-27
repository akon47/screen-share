<template>
  <main class="page home">
    <h1 class="page-title">{{ $t('home.title') }}</h1>
    <p class="page-lead">{{ $t('home.lead') }}</p>

    <section class="card">
      <router-link v-if="canShare" class="btn primary large block" to="/screen-sharing/create-channel">
        <app-icon name="monitor"/>{{ $t('home.newSharing') }}
      </router-link>
      <join-channel-form :primary="!canShare"/>
    </section>

    <router-link class="card browse" to="/screen-sharing/public-channels">
      <app-icon name="globe"/>
      <span>
        <strong>{{ $t('home.browsePublic') }}</strong>
        <small>{{ $t('home.browsePublicHint') }}</small>
      </span>
      <app-icon class="go" name="back"/>
    </router-link>

    <p v-if="!canShare" class="note">{{ $t('home.shareOnPc') }}</p>
  </main>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import JoinChannelForm from '@/components/JoinChannelForm.vue';
import { canCaptureScreen } from '@/utils/device';

export default defineComponent({
  name: 'ScreenSharingView',
  components: { AppIcon, JoinChannelForm },
  data() {
    return { canShare: canCaptureScreen() };
  },
});
</script>

<style scoped>
.home { display: grid; align-content: start; }
.home > .card { margin-top: 24px; }
.home > .card + .card { margin-top: 12px; }
.home .btn.large { margin-bottom: 24px; }

.browse {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  color: var(--text);
}

.browse > span { flex: 1; display: grid; gap: 2px; }
.browse strong { font-weight: 600; }
.browse small { color: var(--text-3); font-size: 14px; line-height: 20px; }
.browse .app-icon { color: var(--accent); }
.browse .go { color: var(--text-3); transform: scaleX(-1); }

.note {
  margin-top: 20px;
  color: var(--text-3);
  font-size: 14px;
  line-height: 20px;
  text-align: center;
}

@media (hover: hover) {
  .browse:hover strong { color: var(--accent-text); }
}
</style>
