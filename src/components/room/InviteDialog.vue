<template>
  <app-modal :title="$t('channel.inviteTitle')" @close="$emit('close')">
    <div class="invite">
      <div class="qr"><img v-if="qr" :src="qr" width="200" height="200" :alt="$t('channel.qrTitle')"/></div>
      <p>{{ $t('channel.inviteMessage') }}</p>
      <input class="input" type="text" readonly :value="link" :aria-label="$t('channel.inviteLink')" @focus="($event.target as HTMLInputElement).select()"/>
      <div class="actions">
        <button type="button" class="btn" :class="{ primary: !canShare }" @click="copy"><app-icon name="copy"/>{{ $t('channel.copyLink') }}</button>
        <button v-if="canShare" type="button" class="btn primary" @click="share"><app-icon name="share"/>{{ $t('channel.sendLink') }}</button>
      </div>
    </div>
  </app-modal>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import QRCode from 'qrcode';
import AppIcon from '@/components/common/AppIcon.vue';
import AppModal from '@/components/common/AppModal.vue';
import { isTouchDevice } from '@/utils/device';
import { copyText } from '@/utils/ui';

export default defineComponent({
  name: 'InviteDialog',
  components: { AppIcon, AppModal },
  emits: ['close'],
  props: {
    link: { type: String, required: true },
    title: { type: String, default: '' },
  },
  data() {
    return {
      qr: '',
      // The system share sheet is what people expect on a phone; on a PC it is not.
      canShare: isTouchDevice() && typeof (navigator as any).share === 'function',
    };
  },
  methods: {
    async copy() {
      if (await copyText(this.link)) {
        this.$toast.success(String(this.$t('channel.linkCopied')));
      } else {
        this.$toast.error(String(this.$t('channel.copyFailed')));
      }
    },
    async share() {
      try {
        await (navigator as any).share({ title: this.title || String(this.$t('common.appTitle')), url: this.link });
      } catch {
        // The sheet was closed.
      }
    },
  },
  async mounted() {
    try {
      // Vector, so that it stays sharp at any pixel density.
      const svg = await QRCode.toString(this.link, { type: 'svg', margin: 0 });
      this.qr = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    } catch {
      this.qr = '';
    }
  },
});
</script>

<style scoped>
.invite { display: grid; gap: 14px; justify-items: center; }
.invite p { color: var(--text-2); font-size: 15px; line-height: 22px; text-align: center; text-wrap: balance; }
/* Scanners need dark on white, whatever the theme. */
.qr { display: grid; place-items: center; width: 224px; height: 224px; border-radius: 16px; background: #fff; box-shadow: inset 0 0 0 1px var(--line); }
.qr img { display: block; }
.invite .input { font-size: 16px; line-height: 24px; text-overflow: ellipsis; }
.actions { display: flex; gap: 8px; width: 100%; }
.actions .btn { flex: 1; padding: 10px 12px; }

@media (max-height: 520px) {
  .invite { grid-template-columns: auto 1fr; align-items: center; }
  .qr { grid-row: span 3; width: 184px; height: 184px; }
  .qr img { width: 160px; height: 160px; }
}
</style>
