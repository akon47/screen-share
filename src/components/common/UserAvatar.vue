<template>
  <span class="avatar" :class="`c${avatar.color}`" aria-hidden="true">{{ avatar.emoji }}</span>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { avatarOf } from '@/utils/nickname';

export default defineComponent({
  name: 'UserAvatar',
  props: {
    userId: { type: String, required: true },
  },
  computed: {
    avatar(): { emoji: string; color: number } {
      return avatarOf(this.userId);
    },
  },
});
</script>

<style scoped>
.avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 14px;
  font-size: 20px;
  line-height: 1;
  user-select: none;
}

.c0 { background: #ffe1d6; }
.c1 { background: #ffeabf; }
.c2 { background: #e3f3c4; }
.c3 { background: #c9f1dd; }
.c4 { background: #cdeefa; }
.c5 { background: #d6e2ff; }
.c6 { background: #e6dbff; }
.c7 { background: #ffd9ea; }
</style>
