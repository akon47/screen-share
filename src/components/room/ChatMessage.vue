<template>
  <article class="message" :class="{ mine, continued }">
    <user-avatar v-if="!mine && !continued" class="avatar" :user-id="message.authorId"/>
    <div v-if="!mine && !continued" class="name">{{ name }}</div>
    <div class="line">
      <div class="bubble"><template v-for="(part, index) in parts" :key="index"><a v-if="part.link" :href="part.text" target="_blank" rel="noopener noreferrer nofollow">{{ part.text }}</a><template v-else>{{ part.text }}</template></template></div>
      <time :datetime="String(message.createdAt)">{{ time }}</time>
    </div>
  </article>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import dayjs from 'dayjs';
import { SimpleMessageDto } from '@/api/models/sharing.dtos';
import UserAvatar from '@/components/common/UserAvatar.vue';
import { displayName } from '@/utils/nickname';

const CONTINUED_WITHIN_MS = 5 * 60 * 1000;

export default defineComponent({
  name: 'ChatMessage',
  components: { UserAvatar },
  props: {
    message: { type: Object as PropType<SimpleMessageDto>, required: true },
    previous: { type: Object as PropType<SimpleMessageDto>, default: undefined },
    mine: { type: Boolean, default: false },
  },
  computed: {
    name(): string {
      return displayName(this.message.authorId, this.message.authorNickname, this.$i18n.locale);
    },
    continued(): boolean {
      return this.previous?.authorId === this.message.authorId
        && +new Date(this.message.createdAt) - +new Date(this.previous.createdAt) < CONTINUED_WITHIN_MS;
    },
    time(): string {
      const at = dayjs(this.message.createdAt);
      return at.isSame(dayjs(), 'day') ? at.format('HH:mm') : at.format('MM.DD HH:mm');
    },
    parts(): { text: string; link: boolean }[] {
      // What ends a sentence is not part of the address.
      return this.message.message.split(/(https?:\/\/[^\s<>"']*[^\s<>"'.,!?;:)\]}…。、])/g)
        .filter(Boolean)
        .map((text) => ({ text, link: /^https?:\/\//.test(text) }));
    },
  },
});
</script>

<style scoped>
.message { position: relative; flex: none; margin-top: 16px; padding-left: 46px; }
.message.continued { margin-top: 4px; }
.message.mine { padding-left: 40px; }
.message .avatar { position: absolute; top: 0; left: 0; }
.name { margin-bottom: 4px; font-size: 14px; line-height: 20px; font-weight: 600; color: var(--text-2); }
.line { display: flex; align-items: flex-end; gap: 6px; }
.mine .line { flex-direction: row-reverse; }

.bubble {
  min-width: 0;
  padding: 9px 14px;
  border-radius: 18px;
  background: var(--surface-2);
  font-size: 15px;
  line-height: 22px;
  white-space: pre-wrap;
}

.mine .bubble { background: var(--accent); color: #fff; }
.bubble a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
time { flex: none; color: var(--text-3); font-size: 12px; line-height: 20px; }
</style>
