<template>
  <main class="page not-found">
    <h1 class="page-title">{{ $t('notFound.title') }}</h1>
    <p class="page-lead">{{ $t('notFound.detail') }}</p>
    <router-link class="btn primary large" to="/">{{ $t('common.home') }}</router-link>
  </main>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({ name: 'NotFoundView' });
</script>

<style scoped>
.not-found { display: grid; align-content: center; justify-items: center; text-align: center; }
.not-found .btn { margin-top: 28px; min-width: 200px; }
</style>
