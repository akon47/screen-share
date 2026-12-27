<template>
  <form class="card create-form" @submit.prevent="create">
    <label class="field" for="channel-title">
      <span class="label">{{ $t('create.roomTitle') }} <small>{{ $t('common.optional') }}</small></span>
      <input id="channel-title" v-model="title" class="input" type="text" :disabled="isLoading"
             :placeholder="$t('create.titlePlaceholder')" maxlength="100" autocomplete="off"/>
    </label>
    <div class="field">
      <label class="label" for="channel-password">{{ $t('create.password') }} <small>{{ $t('common.optional') }}</small></label>
      <password-field v-model="password" input-id="channel-password" :disabled="isLoading" :placeholder="$t('create.passwordPlaceholder')"/>
    </div>
    <label class="switch-row">
      <span>
        <span class="switch-title">{{ $t('create.makePublic') }}</span>
        <span class="field-hint">{{ $t('create.makePublicHint') }}</span>
      </span>
      <input v-model="isPublic" type="checkbox" role="switch" :disabled="isLoading"/>
      <span class="switch" aria-hidden="true"/>
    </label>
    <button type="submit" class="btn primary large block" :disabled="isLoading">{{ $t('create.create') }}</button>
  </form>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { createSharingChannel } from '@/api/sharing';
import { apiErrorText } from '@/utils/apiError';
import PasswordField from '@/components/common/PasswordField.vue';
import { saveRoomSession } from '@/utils/roomSession';

export default defineComponent({
  name: 'CreateChannelForm',
  components: { PasswordField },
  data() {
    return {
      title: '',
      password: '',
      isPublic: false,
      isLoading: false,
    };
  },
  methods: {
    async create() {
      if (this.isLoading) {
        return;
      }
      this.isLoading = true;
      try {
        const title = this.title.trim() || null;
        const room = await createSharingChannel({ password: this.password, title, isPublic: this.isPublic });
        saveRoomSession(room.channelId, { role: 'host', token: room.hostToken, title });
        await this.$router.push(`/screen-sharing/${room.channelId}`);
      } catch (error) {
        this.$toast.error(apiErrorText(error));
      } finally {
        this.isLoading = false;
      }
    },
  },
});
</script>

<style scoped>
.create-form { display: grid; gap: 24px; margin-top: 24px; }

.switch-row { display: flex; align-items: center; gap: 16px; cursor: pointer; }
.switch-row > span:first-child { flex: 1; display: grid; gap: 4px; }
.switch-title { font-size: 15px; line-height: 22px; font-weight: 600; color: var(--text-2); }
.switch-row input { position: absolute; opacity: 0; pointer-events: none; }

.switch {
  position: relative;
  flex: none;
  width: 52px;
  height: 32px;
  border-radius: 16px;
  background: var(--surface-3);
  transition: background-color .15s ease;
}

.switch::after {
  content: '';
  position: absolute;
  top: 4px;
  left: 4px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .25);
  transition: transform .15s ease;
}

.switch-row input:checked + .switch { background: var(--accent); }
.switch-row input:checked + .switch::after { transform: translateX(20px); }
.switch-row input:focus-visible + .switch { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>
