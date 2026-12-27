<template>
  <!-- Toasts -->
  <div class="toasts" role="status" aria-live="polite">
    <transition-group name="toast">
      <button v-for="item in toasts" :key="item.id" type="button" class="toast" :class="item.kind" @click="dismissToast(item.id)">
        <app-icon v-if="item.kind !== 'info'" :name="item.kind === 'success' ? 'check' : 'alert'"/>
        <span>{{ item.text }}</span>
      </button>
    </transition-group>
  </div>

  <!-- Confirm / prompt -->
  <transition name="modal">
    <app-modal v-if="current" :title="current.title" :closable="false" @close="cancel">
      <form class="dialog" @submit.prevent="submit">
        <p v-if="current.message" class="dialog-message">{{ current.message }}</p>
        <template v-if="current.kind === 'prompt'">
          <password-field v-if="current.password" v-model="value" :placeholder="current.placeholder" :maxlength="current.maxLength || 16"
                          :disabled="busy"/>
          <input v-else v-model="value" class="input" type="text" :placeholder="current.placeholder" :maxlength="current.maxLength || 100"
                 :disabled="busy" autocomplete="off"/>
          <p v-if="error" class="field-error" role="alert">{{ error }}</p>
        </template>
        <div class="dialog-actions">
          <button type="button" class="btn" :disabled="busy" @click="cancel">{{ current.cancelText || $t('common.cancel') }}</button>
          <button type="submit" class="btn" :class="current.danger ? 'danger' : 'primary'" :disabled="busy">
            {{ current.confirmText || $t('common.ok') }}
          </button>
        </div>
      </form>
    </app-modal>
  </transition>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AppModal from '@/components/common/AppModal.vue';
import PasswordField from '@/components/common/PasswordField.vue';
import { dialog, dialogState, dismissToast, OpenDialog, toasts } from '@/utils/ui';

export default defineComponent({
  name: 'AppOverlays',
  components: { AppIcon, AppModal, PasswordField },
  data() {
    return { toasts, value: '', error: '', busy: false };
  },
  computed: {
    current(): OpenDialog | null {
      return dialogState.current;
    },
  },
  watch: {
    current(next: OpenDialog | null) {
      this.value = next?.value ?? '';
      this.error = '';
      this.busy = false;
    },
  },
  methods: {
    dismissToast,
    cancel() {
      if (!this.busy) {
        dialog.close();
      }
    },
    async submit() {
      const current = this.current;
      if (!current || this.busy) {
        return;
      }
      if (current.kind === 'confirm') {
        current.resolve(true);
        return;
      }
      if (current.submit) {
        this.busy = true;
        const error = await current.submit(this.value);
        if (this.current !== current) {
          return;
        }
        this.busy = false;
        if (error) {
          this.error = error;
          return;
        }
      }
      current.resolve(this.value);
    },
  },
});
</script>

<style scoped>
.toasts {
  position: fixed;
  z-index: 60;
  top: calc(68px + env(safe-area-inset-top));
  left: 16px;
  right: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(100%, 440px);
  padding: 12px 18px;
  border: 0;
  border-radius: 14px;
  background: rgba(28, 33, 42, .94);
  color: #fff;
  box-shadow: 0 8px 24px rgba(0, 0, 0, .2);
  font: inherit;
  font-size: 15px;
  font-weight: 500;
  line-height: 22px;
  text-align: left;
  pointer-events: auto;
  cursor: pointer;
}

.toast.success .app-icon { color: #4ade80; }
.toast.error .app-icon { color: #ff8b8b; }

.toast-enter-active, .toast-leave-active { transition: opacity .18s ease, transform .18s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-8px); }
.toast-leave-active { position: absolute; }

.dialog {
  display: grid;
  gap: 16px;
}

.dialog-message {
  color: var(--text-2);
  line-height: 26px;
  white-space: pre-line;
}

.dialog-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 4px;
}

.field-error { margin-top: -8px; }
</style>
