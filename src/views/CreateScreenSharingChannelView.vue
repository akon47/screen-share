<template>
  <main class="page">
    <h1 class="page-title">{{ $t('create.title') }}</h1>
    <p class="page-lead">{{ $t('create.lead') }}</p>
    <create-channel-form/>
  </main>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import CreateChannelForm from '@/components/CreateChannelForm.vue';

export default defineComponent({
  name: 'CreateScreenSharingChannelView',
  components: { CreateChannelForm },
});
</script>
