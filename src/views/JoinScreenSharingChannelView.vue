<template>
  <main class="page">
    <h1 class="page-title">{{ $t('join.title') }}</h1>
    <p class="page-lead">{{ $t('join.lead') }}</p>
    <section class="card">
      <join-channel-form primary/>
    </section>
  </main>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import JoinChannelForm from '@/components/JoinChannelForm.vue';

export default defineComponent({
  name: 'JoinScreenSharingChannelView',
  components: { JoinChannelForm },
});
</script>

<style scoped>
.card { margin-top: 24px; }
</style>
