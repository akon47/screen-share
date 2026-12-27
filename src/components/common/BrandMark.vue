<template>
  <svg class="brand-mark" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
    <rect width="28" height="28" rx="8" fill="#2b6ef2"/>
    <rect x="6" y="7" width="16" height="11" rx="2" fill="#fff"/>
    <rect x="10" y="20" width="8" height="2" rx="1" fill="#fff"/>
    <path d="M12 9.8v5.4a.5.5 0 0 0 .77.42l4.2-2.7a.5.5 0 0 0 0-.84l-4.2-2.7a.5.5 0 0 0-.77.42z" fill="#2b6ef2"/>
  </svg>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({ name: 'BrandMark' });
</script>

<style scoped>
.brand-mark { display: block; flex: none; }
</style>
