<template>
  <svg class="app-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path v-for="(d, index) in paths" :key="index" :d="d"/>
  </svg>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

// Drawn on a 24px grid with a 2px stroke on whole coordinates, and always shown at
// 24px: straight edges then fall exactly on pixels and stay sharp on every screen.
const ICONS: Record<string, string[]> = {
  monitor: ['M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M8 21h8', 'M12 17v4'],
  swap: ['M4 8h15', 'M15 4l4 4-4 4', 'M20 16H5', 'M9 12l-4 4 4 4'],
  stop: ['M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z'],
  volume: ['M11 5L7 9H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h3l4 4z', 'M15 9a4 4 0 0 1 0 6', 'M18 6a8 8 0 0 1 0 12'],
  muted: ['M11 5L7 9H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h3l4 4z', 'M16 9l6 6', 'M22 9l-6 6'],
  expand: ['M9 4H6a2 2 0 0 0-2 2v3', 'M15 4h3a2 2 0 0 1 2 2v3', 'M9 20H6a2 2 0 0 1-2-2v-3', 'M15 20h3a2 2 0 0 0 2-2v-3'],
  shrink: ['M4 9h3a2 2 0 0 0 2-2V4', 'M20 9h-3a2 2 0 0 1-2-2V4', 'M4 15h3a2 2 0 0 1 2 2v3', 'M20 15h-3a2 2 0 0 0-2 2v3'],
  pen: ['M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19z', 'M14 6l4 4'],
  eraser: ['M7 20l-3-3a2 2 0 0 1 0-3L14 4a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-9 9z', 'M9 9l7 7', 'M7 20h14'],
  trash: ['M4 7h16', 'M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2', 'M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12', 'M10 11v5', 'M14 11v5'],
  sliders: ['M4 7h10', 'M18 7h2', 'M4 17h2', 'M10 17h10', 'M16 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', 'M8 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'],
  smile: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M8 14a4.5 4.5 0 0 0 8 0', 'M9 9v1', 'M15 9v1'],
  invite: ['M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M2 20a7 7 0 0 1 14 0', 'M19 8v6', 'M16 11h6'],
  users: ['M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M2 20a7 7 0 0 1 14 0', 'M16 4a4 4 0 0 1 0 8', 'M19 15a7 7 0 0 1 3 5'],
  chat: ['M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M8 9h8', 'M8 12h5'],
  leave: ['M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4', 'M10 12h11', 'M17 8l4 4-4 4'],
  enter: ['M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4', 'M3 12h11', 'M10 8l4 4-4 4'],
  globe: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M3 12h18', 'M12 3a14 14 0 0 1 0 18', 'M12 3a14 14 0 0 0 0 18'],
  copy: ['M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z', 'M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2'],
  share: ['M12 3v12', 'M8 7l4-4 4 4', 'M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1'],
  refresh: ['M20 11a8 8 0 1 0-2 6', 'M20 5v6h-6'],
  more: ['M4.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0z', 'M11.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0z', 'M18.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0z'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 13l4 4L19 7'],
  back: ['M15 5l-7 7 7 7'],
  down: ['M5 9l7 7 7-7'],
  send: ['M12 20V5', 'M5 11l7-7 7 7'],
  sun: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2v2', 'M12 20v2', 'M2 12h2', 'M20 12h2', 'M5 5l1 1', 'M18 18l1 1', 'M5 19l1-1', 'M18 6l1-1'],
  moon: ['M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z'],
  eye: ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  eyeOff: ['M10 5a9 9 0 0 1 2 0c6 0 10 7 10 7a18 18 0 0 1-3 4', 'M6 7a17 17 0 0 0-4 5s4 7 10 7a9 9 0 0 0 5-1', 'M10 10a3 3 0 0 0 4 4', 'M3 3l18 18'],
  alert: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 8v5', 'M12 16h.01'],
  play: ['M8 5l11 7-11 7z'],
  remove: ['M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M2 20a7 7 0 0 1 14 0', 'M17 9l5 5', 'M22 9l-5 5'],
};

export default defineComponent({
  name: 'AppIcon',
  props: {
    name: { type: String, required: true },
  },
  computed: {
    paths(): string[] {
      return ICONS[this.name] ?? [];
    },
  },
});
</script>

<style scoped>
.app-icon {
  display: block;
  flex: none;
}
</style>
