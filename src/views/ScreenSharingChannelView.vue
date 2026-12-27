<template>
  <sharing-room v-if="session" ref="room" :key="session.token" :channel-id="channelId" :session="session" @expired="onExpired"/>
  <main v-else class="page gate">
    <template v-if="error">
      <span class="gate-icon"><app-icon name="alert"/></span>
      <h1 class="page-title">{{ error }}</h1>
      <div class="gate-actions">
        <button type="button" class="btn primary" @click="join('')">{{ $t('common.retry') }}</button>
        <router-link class="btn" to="/">{{ $t('common.home') }}</router-link>
      </div>
    </template>
    <loading-spinner v-else/>
  </main>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { joinSharingChannel } from '@/api/sharing';
import AppIcon from '@/components/common/AppIcon.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import SharingRoom from '@/components/room/SharingRoom.vue';
import { apiErrorText, isApiError } from '@/utils/apiError';
import { clearRoomSession, extractChannelId, loadRoomSession, RoomSession, saveRoomSession } from '@/utils/roomSession';

// The way in: finds this tab's seat in the room, or joins as a guest (asking for the
// password only when the room has one), and then hands over to the room itself.
export default defineComponent({
  name: 'ScreenSharingChannelView',
  components: { AppIcon, LoadingSpinner, SharingRoom },
  props: {
    channelId: { type: String, required: true },
  },
  data() {
    return {
      session: null as null | RoomSession,
      error: '',
      left: false,
    };
  },
  methods: {
    // Resolves to an error message, or nothing when the room could be entered.
    async tryJoin(password: string): Promise<'password' | string | undefined> {
      try {
        const response = await joinSharingChannel(this.channelId, { password });
        const session: RoomSession = { role: 'guest', token: response.guestToken, title: response.title };
        saveRoomSession(this.channelId, session);
        if (!this.left) {
          this.session = session;
        }
        return undefined;
      } catch (error) {
        return isApiError(error, 'isUnauthorized') ? 'password' : apiErrorText(error);
      }
    },
    async join(password: string) {
      this.error = '';
      if (!extractChannelId(this.channelId)) {
        this.error = String(this.$t('join.notFound'));
        return;
      }
      const result = await this.tryJoin(password);
      if (result !== 'password') {
        this.error = result ?? '';
        return;
      }
      if (this.left) {
        return;
      }
      const entered = await this.$dialog.prompt({
        title: String(this.$t('join.passwordTitle')),
        message: String(this.$t('join.passwordMessage')),
        placeholder: String(this.$t('join.passwordPlaceholder')),
        password: true,
        maxLength: 16,
        confirmText: String(this.$t('join.join')),
        submit: async (value) => {
          const retry = await this.tryJoin(value);
          return retry === 'password' ? String(this.$t('join.invalidPassword')) : retry;
        },
      });
      if (entered === null && !this.left) {
        this.$router.replace('/');
      }
    },
    // The server no longer knows this seat (the room was cleaned up, or a day passed).
    onExpired() {
      const wasHost = this.session?.role === 'host';
      clearRoomSession(this.channelId);
      this.session = null;
      if (wasHost) {
        this.error = String(this.$t('channel.endedTitle'));
      } else {
        this.join('');
      }
    },
  },
  async beforeRouteLeave() {
    return (await (this.$refs.room as InstanceType<typeof SharingRoom> | undefined)?.mayLeave()) ?? true;
  },
  created() {
    this.session = loadRoomSession(this.channelId);
    if (!this.session) {
      this.join('');
    }
  },
  unmounted() {
    this.left = true;
    this.$dialog.close();
  },
});
</script>

<style scoped>
.gate { display: grid; align-content: center; justify-items: center; gap: 16px; text-align: center; }
.gate-icon { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 22px; background: var(--surface); color: var(--text-3); }
.gate .page-title { font-size: 21px; line-height: 30px; }
.gate-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 8px; }
.gate-actions .btn { min-width: 132px; }
</style>
