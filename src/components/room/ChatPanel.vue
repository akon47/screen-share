<template>
  <section class="chat" :aria-label="$t('channel.chat')">
    <div ref="list" class="messages" tabindex="0" @scroll.passive="onScroll">
      <div v-if="messages.length > 0" class="spacer"/>
      <p v-if="loaded && messages.length === 0" class="empty">{{ $t('chat.empty') }}</p>
      <chat-message v-for="(message, index) in messages" :key="message.id" :message="message" :previous="messages[index - 1]" :mine="message.authorId === myId"/>
    </div>
    <button v-if="unseen > 0" type="button" class="jump" @click="scrollToEnd('smooth')"><app-icon name="down"/>{{ $t('chat.newMessages') }}</button>
    <form class="composer" @submit.prevent="send">
      <textarea ref="input" v-model="text" class="input" rows="1" maxlength="1000" :placeholder="$t('chat.placeholder')"
                :aria-label="$t('chat.placeholder')" @input="fit" @keydown.enter="onEnter"/>
      <button type="submit" class="send" :disabled="!text.trim() || sending" :aria-label="$t('chat.send')"
              @pointerdown.prevent @mousedown.prevent><app-icon name="send"/></button>
    </form>
  </section>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { createMessage, getChannelMessages } from '@/api/sharing';
import { ChannelUserDto, SimpleMessageDto } from '@/api/models/sharing.dtos';
import AppIcon from '@/components/common/AppIcon.vue';
import ChatMessage from '@/components/room/ChatMessage.vue';
import { apiErrorText } from '@/utils/apiError';
import { isTouchDevice } from '@/utils/device';

const PAGE_SIZE = 50;

export default defineComponent({
  name: 'ChatPanel',
  components: { AppIcon, ChatMessage },
  props: {
    token: { type: String, required: true },
    channelId: { type: String, required: true },
    myId: { type: String, required: true },
    newMessage: { type: Object as PropType<SimpleMessageDto | null>, default: null },
    updatedUser: { type: Object as PropType<ChannelUserDto | null>, default: null },
    // Changes after a reconnect: messages sent in the meantime have to be fetched.
    reloadKey: { type: Number, default: 0 },
  },
  data() {
    return {
      messages: [] as SimpleMessageDto[],
      cursorId: '' as string,
      text: '',
      sending: false,
      loading: false,
      loaded: false,
      atEnd: true,
      unseen: 0,
      observer: null as null | ResizeObserver,
    };
  },
  watch: {
    newMessage(message: SimpleMessageDto | null) {
      if (!message || this.messages.some((known) => known.id === message.id)) {
        return;
      }
      this.messages.push(message);
      if (this.atEnd || message.authorId === this.myId) {
        this.$nextTick(() => this.scrollToEnd('smooth'));
      } else {
        this.unseen++;
      }
    },
    updatedUser(user: ChannelUserDto | null) {
      if (user?.id) {
        this.messages = this.messages.map((message) =>
          message.authorId === user.id ? { ...message, authorNickname: user.nickname ?? null } : message);
      }
    },
    reloadKey() {
      this.load();
    },
  },
  methods: {
    list(): HTMLElement {
      return this.$refs.list as HTMLElement;
    },
    async load() {
      try {
        const page = await getChannelMessages(this.token, this.channelId, PAGE_SIZE);
        const fetched = page.data.slice().reverse();
        const ids = new Set(fetched.map((message) => message.id));
        // Keep what arrived over the socket while the request was on its way.
        const newest = fetched.length ? +new Date(fetched[fetched.length - 1].createdAt) : 0;
        this.messages = fetched.concat(this.messages.filter((message) => !ids.has(message.id) && +new Date(message.createdAt) > newest));
        this.cursorId = page.last ? '' : page.cursorId ?? '';
        this.loaded = true;
        this.$nextTick(() => this.scrollToEnd());
      } catch (error) {
        this.loaded = true;
        this.$toast.error(apiErrorText(error));
      }
    },
    async loadOlder() {
      if (this.loading || !this.cursorId) {
        return;
      }
      this.loading = true;
      try {
        const page = await getChannelMessages(this.token, this.channelId, PAGE_SIZE, this.cursorId);
        const list = this.list();
        const before = list.scrollHeight - list.scrollTop;
        this.messages = page.data.slice().reverse().concat(this.messages);
        this.cursorId = page.last ? '' : page.cursorId ?? '';
        // Keep the message under the reader's eyes where it is.
        this.$nextTick(() => { list.scrollTop = list.scrollHeight - before; });
      } catch {
        this.cursorId = '';
      } finally {
        this.loading = false;
      }
    },
    onScroll() {
      const list = this.list();
      this.atEnd = list.scrollTop + list.clientHeight >= list.scrollHeight - 40;
      if (this.atEnd) {
        this.unseen = 0;
      }
      if (list.scrollTop < 80) {
        this.loadOlder();
      }
    },
    scrollToEnd(behavior: 'auto' | 'smooth' = 'auto') {
      const list = this.list();
      list?.scrollTo({ top: list.scrollHeight, behavior });
      this.unseen = 0;
    },
    onEnter(event: KeyboardEvent) {
      // While Korean / Japanese is being composed, Enter finishes the character.
      // On a touch keyboard Enter is the only way to start a new line.
      if (event.isComposing || event.keyCode === 229 || event.shiftKey || event.altKey || isTouchDevice()) {
        return;
      }
      event.preventDefault();
      this.send();
    },
    // Grow with the text, up to about five lines.
    fit() {
      const input = this.$refs.input as HTMLTextAreaElement;
      input.style.height = 'auto';
      input.style.height = `${Math.min(input.scrollHeight + 2, 132)}px`;
    },
    async send() {
      const text = this.text.trim();
      if (!text || this.sending) {
        return;
      }
      this.sending = true;
      // Cleared at once, so that the next message can be typed meanwhile.
      this.text = '';
      this.$nextTick(this.fit);
      try {
        await createMessage(this.token, this.channelId, text);
      } catch (error) {
        this.text = this.text ? `${text}\n${this.text}` : text;
        this.$nextTick(this.fit);
        this.$toast.error(apiErrorText(error));
      } finally {
        this.sending = false;
      }
    },
  },
  mounted() {
    this.load();
    // Opening the keyboard shrinks the list; stay at the newest message.
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => {
        if (this.atEnd) {
          this.scrollToEnd();
        }
      });
      this.observer.observe(this.list());
    }
  },
  unmounted() {
    this.observer?.disconnect();
  },
});
</script>

<style scoped>
.chat { position: relative; display: flex; flex-direction: column; min-height: 0; height: 100%; }

.messages {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 12px 16px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* Few messages sit at the bottom, next to the composer. */
.spacer { flex: 1 0 0; }
.empty { margin: auto 0; padding: 16px; color: var(--text-3); font-size: 15px; line-height: 22px; text-align: center; white-space: pre-line; }

.jump {
  position: absolute;
  left: 50%;
  bottom: 84px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 16px 0 10px;
  border: 0;
  border-radius: 20px;
  background: var(--text);
  color: var(--surface);
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  white-space: nowrap;
  box-shadow: 0 4px 16px rgba(0, 0, 0, .25);
}

.composer {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 8px 12px calc(12px + var(--safe-bottom, 0px));
}

.composer .input { flex: 1; min-width: 0; height: 48px; min-height: 48px; max-height: 132px; padding: 11px 16px; border-radius: 24px; line-height: 24px; resize: none; }

.send {
  display: grid;
  place-items: center;
  flex: none;
  width: 48px;
  height: 48px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  transition: background-color .15s ease;
}

.send:disabled { background: var(--surface-3); color: var(--text-3); }
</style>
