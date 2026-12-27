<template>
  <span class="spinner" role="progressbar" :aria-label="$t('common.loading')"/>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({ name: 'LoadingSpinner' });
</script>

<style scoped>
.spinner {
  display: block;
  flex: none;
  width: 36px;
  height: 36px;
  border: 3px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  opacity: .7;
  animation: spin .9s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }
</style>
