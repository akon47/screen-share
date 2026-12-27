<template>
  <section class="people" :aria-label="$t('channel.people')">
    <ul>
      <li v-for="user in sorted" :key="user.id">
        <user-avatar :user-id="user.id"/>
        <span class="who">
          <span class="name">{{ nameOf(user) }}</span>
          <small v-if="tagsOf(user)">{{ tagsOf(user) }}</small>
        </span>
        <button v-if="user.id === myId" type="button" class="btn small" @click="$emit('rename')">{{ $t('nickname.change') }}</button>
        <button v-else-if="isHost && user.roleType !== 'HOST'" type="button" class="icon-btn" :aria-label="$t('nickname.kickNamed', { name: nameOf(user) })"
                :title="$t('nickname.kick')" @click="$emit('kick', user)"><app-icon name="remove"/></button>
      </li>
    </ul>
  </section>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { ChannelUserDto } from '@/api/models/sharing.dtos';
import AppIcon from '@/components/common/AppIcon.vue';
import UserAvatar from '@/components/common/UserAvatar.vue';
import { displayName } from '@/utils/nickname';

export default defineComponent({
  name: 'PeoplePanel',
  components: { AppIcon, UserAvatar },
  emits: ['rename', 'kick'],
  props: {
    users: { type: Array as PropType<ChannelUserDto[]>, required: true },
    myId: { type: String, required: true },
    isHost: { type: Boolean, default: false },
  },
  computed: {
    // Host first, then me, then everyone else by name, so rows do not jump about.
    sorted(): ChannelUserDto[] {
      const rank = (user: ChannelUserDto) => (user.roleType === 'HOST' ? 0 : user.id === this.myId ? 1 : 2);
      return this.users.slice().sort((a, b) => rank(a) - rank(b) || this.nameOf(a).localeCompare(this.nameOf(b)));
    },
  },
  methods: {
    nameOf(user: ChannelUserDto): string {
      return displayName(user.id, user.nickname, this.$i18n.locale);
    },
    tagsOf(user: ChannelUserDto): string {
      return [
        user.roleType === 'HOST' ? this.$t('nickname.host') : '',
        user.id === this.myId ? this.$t('nickname.me') : '',
      ].filter(Boolean).join(' · ');
    },
  },
});
</script>

<style scoped>
.people { height: 100%; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 8px 16px calc(12px + var(--safe-bottom, 0px)); }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; min-height: 56px; }
.who { flex: 1; min-width: 0; display: grid; }
.name { overflow: hidden; font-weight: 600; font-size: 15px; line-height: 22px; text-overflow: ellipsis; white-space: nowrap; }
small { color: var(--accent-text); font-size: 13px; line-height: 20px; font-weight: 500; }
.btn.small { flex: none; min-height: 36px; padding: 6px 12px; border-radius: 10px; font-size: 14px; line-height: 20px; }
li .icon-btn { margin-right: -10px; color: var(--text-3); }
</style>
