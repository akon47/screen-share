<template>
  <div class="modal-backdrop" @pointerdown.self="$emit('close')" @keydown.esc.stop="$emit('close')" @keydown.tab="trapFocus">
    <section ref="card" class="modal-card" role="dialog" aria-modal="true" :aria-label="title" tabindex="-1">
      <header class="modal-head">
        <h2>{{ title }}</h2>
        <button v-if="closable" type="button" class="icon-btn" :aria-label="$t('common.close')" @click="$emit('close')">
          <app-icon name="close"/>
        </button>
      </header>
      <slot/>
    </section>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled])';

export default defineComponent({
  name: 'AppModal',
  components: { AppIcon },
  emits: ['close'],
  props: {
    title: { type: String, required: true },
    closable: { type: Boolean, default: true },
  },
  data() {
    return { opener: null as null | HTMLElement };
  },
  methods: {
    trapFocus(event: KeyboardEvent) {
      const items = Array.from((this.$refs.card as HTMLElement).querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === this.$refs.card)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    },
  },
  mounted() {
    this.opener = document.activeElement as HTMLElement | null;
    const card = this.$refs.card as HTMLElement;
    const input = card.querySelector<HTMLInputElement>('input:not([readonly])');
    (input ?? card).focus();
    input?.select();
  },
  unmounted() {
    if (this.opener && document.contains(this.opener)) {
      this.opener.focus({ preventScroll: true });
    }
  },
});
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  z-index: 50;
  top: var(--app-top, 0);
  left: 0;
  width: 100%;
  height: var(--app-height, 100%);
  display: grid;
  place-items: center;
  padding: 16px;
  overflow-y: auto;
  background: rgba(12, 16, 24, .5);
}

.modal-card {
  width: 100%;
  max-width: 380px;
  padding: 24px;
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-2);
  outline: none;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 28px;
  margin-bottom: 12px;
}

.modal-head h2 {
  font-size: 19px;
  font-weight: 700;
  line-height: 28px;
}

.modal-head .icon-btn { margin: -8px -10px -8px 0; }

/* Within thumb reach on phones. */
@media (max-width: 600px) and (orientation: portrait) {
  .modal-backdrop { place-items: end center; padding: 12px 12px calc(12px + env(safe-area-inset-bottom)); }
}

.modal-enter-active, .modal-leave-active { transition: opacity .16s ease; }
.modal-enter-active .modal-card, .modal-leave-active .modal-card { transition: transform .16s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from .modal-card, .modal-leave-to .modal-card { transform: translateY(12px); }
</style>
