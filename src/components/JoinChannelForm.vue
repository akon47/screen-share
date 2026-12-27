<template>
  <form class="join-form" @submit.prevent="join">
    <label class="field" for="channel-id">
      <span class="label">{{ $t('join.channelId') }}</span>
      <input id="channel-id" v-model="text" class="input" type="text" :placeholder="$t('join.channelIdPlaceholder')"
             :aria-invalid="!!error" inputmode="url" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false"
             @input="error = ''"/>
    </label>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
    <button type="submit" class="btn block" :class="{ primary, large: primary }" :disabled="!text.trim()">
      <app-icon name="enter"/>{{ $t('join.join') }}
    </button>
  </form>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import { extractChannelId } from '@/utils/roomSession';

export default defineComponent({
  name: 'JoinChannelForm',
  components: { AppIcon },
  props: {
    primary: { type: Boolean, default: false },
  },
  data() {
    return { text: '', error: '' };
  },
  methods: {
    // The room itself asks for the password, and only when there is one.
    join() {
      const channelId = extractChannelId(this.text);
      if (!channelId) {
        this.error = String(this.$t('join.invalidId'));
        return;
      }
      this.$router.push(`/screen-sharing/${channelId}`);
    },
  },
});
</script>

<style scoped>
.join-form { display: grid; gap: 12px; }
</style>
