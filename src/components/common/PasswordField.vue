<template>
  <span class="password-field">
    <input :id="inputId" class="input" :type="visible ? 'text' : 'password'" :value="modelValue" :placeholder="placeholder"
           :disabled="disabled" :maxlength="maxlength" autocomplete="off" autocapitalize="off" spellcheck="false"
           data-1p-ignore data-lpignore="true"
           @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"/>
    <button type="button" class="icon-btn" :aria-label="$t(visible ? 'common.hidePassword' : 'common.showPassword')"
            :aria-pressed="visible" @click="visible = !visible">
      <app-icon :name="visible ? 'eyeOff' : 'eye'"/>
    </button>
  </span>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';

export default defineComponent({
  name: 'PasswordField',
  components: { AppIcon },
  emits: ['update:modelValue'],
  props: {
    modelValue: { type: String, required: true },
    inputId: { type: String, default: undefined },
    placeholder: { type: String, default: '' },
    maxlength: { type: Number, default: 16 },
    disabled: { type: Boolean, default: false },
  },
  data() {
    return { visible: false };
  },
});
</script>

<style scoped>
.password-field {
  position: relative;
  display: block;
}

.password-field .input {
  padding-right: 52px;
}

.password-field .icon-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  color: var(--text-3);
}
</style>
