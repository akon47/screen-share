<template>
  <div class="draw-toolbar" role="toolbar" :aria-label="$t('channel.draw')">
    <button type="button" :class="{ on: pen.tool === 'pen' }" :aria-label="$t('channel.drawPen')" :title="$t('channel.drawPen')"
            :aria-pressed="pen.tool === 'pen'" @click="change({ tool: 'pen' })"><app-icon name="pen"/></button>
    <button type="button" :class="{ on: pen.tool === 'eraser' }" :aria-label="$t('channel.drawEraser')" :title="$t('channel.drawEraser')"
            :aria-pressed="pen.tool === 'eraser'" @click="change({ tool: 'eraser' })"><app-icon name="eraser"/></button>
    <span class="sep"/>
    <button v-for="color in colors" :key="color.value" type="button" class="swatch" :class="{ on: pen.color === color.value && pen.tool === 'pen' }"
            :aria-label="$t(`color.${color.name}`)" :title="$t(`color.${color.name}`)" @click="change({ color: color.value, tool: 'pen' })">
      <span :style="{ background: color.value }"/>
    </button>
    <span class="sep"/>
    <button v-for="width in widths" :key="width" type="button" class="width" :class="{ on: pen.width === width }"
            :aria-label="`${$t('channel.drawWidth')} ${width}`" :title="$t('channel.drawWidth')" @click="change({ width })">
      <span :style="{ width: `${width}px`, height: `${width}px` }"/>
    </button>
    <span class="sep"/>
    <button type="button" :aria-label="$t('channel.drawClear')" :title="$t('channel.drawClear')" @click="$emit('clear')"><app-icon name="trash"/></button>
    <button type="button" :aria-label="$t('channel.drawClose')" :title="$t('channel.drawClose')" @click="$emit('close')"><app-icon name="close"/></button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import { Pen } from '@/components/room/StageView.vue';

export default defineComponent({
  name: 'DrawToolbar',
  components: { AppIcon },
  emits: ['update:pen', 'clear', 'close'],
  props: {
    pen: { type: Object as PropType<Pen>, required: true },
  },
  data() {
    return {
      colors: [
        { name: 'red', value: '#ff3b30' }, { name: 'yellow', value: '#ffcc00' }, { name: 'green', value: '#34c759' },
        { name: 'blue', value: '#0a84ff' }, { name: 'white', value: '#ffffff' }, { name: 'black', value: '#000000' },
      ],
      widths: [4, 8, 16],
    };
  },
  methods: {
    change(change: Partial<Pen>) {
      this.$emit('update:pen', { ...this.pen, ...change });
    },
  },
});
</script>

<style scoped>
.draw-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 6px;
  border-radius: 18px;
  background: rgba(20, 24, 31, .92);
  box-shadow: 0 6px 24px rgba(0, 0, 0, .35);
}

button { display: grid; place-items: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 12px; background: transparent; color: #fff; }
button.on { background: rgba(255, 255, 255, .24); }
.swatch span { width: 22px; height: 22px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .45); }
.width span { border-radius: 50%; background: #fff; }
.sep { width: 1px; height: 24px; margin: 0 4px; background: rgba(255, 255, 255, .22); }

@media (hover: hover) {
  button:hover { background: rgba(255, 255, 255, .14); }
  button.on:hover { background: rgba(255, 255, 255, .24); }
}

@media (max-width: 640px) { .sep { display: none; } }
</style>
