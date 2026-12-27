<template>
  <div ref="stage" class="stage-view" :class="{ zoomed: view.s > 1, panning }"
       @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @dblclick="onDoubleClick">
    <div class="picture" :style="{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }">
      <!-- Never display:none: Safari does not start a video that is not laid out. -->
      <video ref="video" playsinline autoplay muted disablepictureinpicture disableremoteplayback/>
      <canvas v-show="painted" ref="paint"/>
      <canvas ref="draw" class="draw" :class="{ active: drawing }" @pointerdown="onDrawDown" @pointermove="onDrawMove"
              @pointerup="onDrawUp" @pointercancel="onDrawUp"/>
    </div>
    <button v-if="view.s > 1" type="button" class="zoom-chip" :aria-label="$t('channel.zoomReset')" @pointerdown.stop @dblclick.stop @click="resetZoom">
      {{ Math.round(view.s * 100) }}%<app-icon name="close"/>
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, markRaw, PropType } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import { DrawPayloadDto } from '@/api/models/sharing.dtos';
import { AnnotationLayer, Stroke } from '@/utils/annotations';
import { FramePainter, needsFramePainter } from '@/utils/framePainter';

export interface Pen {
  tool: 'pen' | 'eraser';
  color: string;
  width: number;
}

const MAX_ZOOM = 6;
const DOUBLE_TAP_ZOOM = 2.5;
const TAP_MOVE_PX = 10;
const TAP_MS = 300;
// Points per message, kept under the server's limit.
const REPLAY_CHUNK = 400;

const round = (value: number) => Math.round(value * 10000) / 10000;

// The shared picture itself: video, annotations on top, zooming and panning.
export default defineComponent({
  name: 'StageView',
  components: { AppIcon },
  emits: ['tap', 'fullscreen', 'blocked', 'playing', 'ratio', 'stroke'],
  props: {
    drawing: { type: Boolean, default: false },
    pen: { type: Object as PropType<Pen>, required: true },
  },
  data() {
    return {
      painted: needsFramePainter(),
      view: { x: 0, y: 0, s: 1 },
      panning: false,
      pointers: markRaw(new Map<number, { x: number; y: number }>()),
      gesture: null as null | { at: number; x: number; y: number; moved: boolean },
      lastTap: { at: 0, x: 0, y: 0 },
      layer: null as null | AnnotationLayer,
      painter: null as null | FramePainter,
      stroke: null as null | Stroke,
      pending: [] as number[],
      flushing: false,
      strokeSeq: 0,
      observer: null as null | ResizeObserver,
    };
  },
  methods: {
    video(): HTMLVideoElement {
      return this.$refs.video as HTMLVideoElement;
    },
    // ---- Playback ---------------------------------------------------------
    setStream(stream: MediaStream | null) {
      const video = this.video();
      // Set as properties too: autoplay is only allowed while really muted.
      video.defaultMuted = true;
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      this.resetZoom();
      this.painter?.stop();
      if (stream) {
        this.painter?.start();
        this.play();
      }
    },
    async play() {
      const video = this.video();
      if (!video.srcObject) {
        return;
      }
      try {
        await video.play();
        this.$emit('playing');
      } catch (error: any) {
        // The browser wants a tap first (e.g. low power mode on a phone).
        if (error?.name === 'NotAllowedError') {
          this.$emit('blocked');
        }
      }
    },
    onPause() {
      // Switching apps or a phone call pauses the video; pick it up again.
      window.setTimeout(() => {
        const video = this.video();
        if (video?.paused && !document.hidden) {
          this.play();
        }
      }, 200);
    },
    onVisible() {
      if (!document.hidden && this.video()?.paused) {
        this.play();
      }
    },
    setMuted(muted: boolean) {
      this.video().muted = muted;
      if (!muted) {
        this.play();
      }
    },
    size(): { width: number; height: number } {
      const video = this.video();
      return { width: video?.videoWidth ?? 0, height: video?.videoHeight ?? 0 };
    },
    onPictureSize() {
      const { width, height } = this.size();
      if (width && height) {
        this.$emit('ratio', width / height);
      }
      this.layer?.redraw();
    },
    // ---- Zoom and pan -----------------------------------------------------
    local(event: { clientX: number; clientY: number }) {
      const rect = (this.$refs.stage as HTMLElement).getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    },
    setView(x: number, y: number, s: number) {
      const stage = this.$refs.stage as HTMLElement;
      const scale = Math.min(MAX_ZOOM, Math.max(1, s));
      const clamp = (value: number, size: number) => Math.min(0, Math.max(size - size * scale, value));
      this.view = { s: scale, x: clamp(x, stage.clientWidth), y: clamp(y, stage.clientHeight) };
    },
    zoomAt(point: { x: number; y: number }, scale: number) {
      const next = Math.min(MAX_ZOOM, Math.max(1, scale));
      const k = next / this.view.s;
      this.setView(point.x - (point.x - this.view.x) * k, point.y - (point.y - this.view.y) * k, next);
    },
    resetZoom() {
      this.setView(0, 0, 1);
      this.sharpen();
    },
    // The canvas is stretched while zooming; draw it at the new resolution afterwards.
    sharpen() {
      this.layer?.resize(this.view.s);
    },
    onWheel(event: WheelEvent) {
      // Ctrl + wheel, which is also what a trackpad pinch sends.
      if (!event.ctrlKey) {
        return;
      }
      event.preventDefault();
      this.zoomAt(this.local(event), this.view.s * Math.exp(-event.deltaY / 200));
      this.sharpen();
    },
    onDown(event: PointerEvent) {
      if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
      }
      const point = this.local(event);
      this.pointers.set(event.pointerId, point);
      this.gesture = this.pointers.size === 1 ? { at: performance.now(), ...point, moved: false } : null;
      if (this.view.s > 1 || this.pointers.size > 1) {
        (this.$refs.stage as HTMLElement).setPointerCapture?.(event.pointerId);
      }
    },
    onMove(event: PointerEvent) {
      const before = this.pointers.get(event.pointerId);
      if (!before) {
        return;
      }
      const point = this.local(event);
      if (this.pointers.size === 2) {
        const other = Array.from(this.pointers.entries()).find(([id]) => id !== event.pointerId)?.[1];
        if (other) {
          const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
          const middle = { x: (point.x + other.x) / 2, y: (point.y + other.y) / 2 };
          const moved = { x: (point.x - before.x) / 2, y: (point.y - before.y) / 2 };
          this.setView(this.view.x + moved.x, this.view.y + moved.y, this.view.s);
          this.zoomAt(middle, this.view.s * distance(point, other) / Math.max(1, distance(before, other)));
        }
      } else if (this.pointers.size === 1) {
        if (this.gesture && Math.hypot(point.x - this.gesture.x, point.y - this.gesture.y) > TAP_MOVE_PX) {
          this.gesture.moved = true;
        }
        if (this.view.s > 1) {
          this.panning = true;
          this.setView(this.view.x + point.x - before.x, this.view.y + point.y - before.y, this.view.s);
        }
      }
      this.pointers.set(event.pointerId, point);
    },
    onUp(event: PointerEvent) {
      if (!this.pointers.delete(event.pointerId)) {
        return;
      }
      if (this.pointers.size > 0) {
        this.gesture = null;
        return;
      }
      this.panning = false;
      const gesture = this.gesture;
      this.gesture = null;
      this.sharpen();
      if (!gesture || gesture.moved || event.type === 'pointercancel' || performance.now() - gesture.at > TAP_MS) {
        return;
      }
      this.$emit('tap', event.pointerType);
      if (event.pointerType === 'mouse') {
        return;
      }
      const at = performance.now();
      if (at - this.lastTap.at < TAP_MS && Math.hypot(gesture.x - this.lastTap.x, gesture.y - this.lastTap.y) < 40) {
        this.lastTap.at = 0;
        if (this.view.s > 1) {
          this.resetZoom();
        } else {
          this.zoomAt(gesture, DOUBLE_TAP_ZOOM);
          this.sharpen();
        }
      } else {
        this.lastTap = { at, x: gesture.x, y: gesture.y };
      }
    },
    onDoubleClick() {
      // A finger's double tap zooms instead (see onUp).
      if (this.lastTap.at === 0 && !this.drawing && window.matchMedia('(pointer: fine)').matches) {
        this.$emit('fullscreen');
      }
    },
    // ---- Annotations ------------------------------------------------------
    clearDrawing() {
      this.stroke = null;
      this.pending = [];
      this.layer?.clear();
    },
    applyStroke(payload: DrawPayloadDto) {
      if (!this.layer || !Array.isArray(payload.points) || payload.points.length < 2) {
        return;
      }
      const points: Stroke['points'] = [];
      for (let i = 0; i + 1 < payload.points.length; i += 2) {
        points.push({ x: payload.points[i], y: payload.points[i + 1] });
      }
      this.layer.append({ id: payload.strokeId, mode: payload.mode === 'eraser' ? 'eraser' : 'pen', color: payload.color, width: payload.width }, points);
    },
    // Everything already broadcast, for someone who has just joined. The unsent tail
    // of a stroke in progress reaches them with the next regular message.
    replay(send: (stroke: Stroke, points: number[]) => void) {
      for (const stroke of this.layer?.strokes ?? []) {
        const sent = stroke.points.length - (stroke === this.stroke ? this.pending.length / 2 : 0);
        for (let start = 0; start < sent; start += REPLAY_CHUNK) {
          const flat: number[] = [];
          stroke.points.slice(start, Math.min(sent, start + REPLAY_CHUNK)).forEach((point) => flat.push(round(point.x), round(point.y)));
          send(stroke, flat);
        }
      }
    },
    drawPoint(event: PointerEvent) {
      const rect = this.layer?.pictureRect() ?? { x: 0, y: 0, w: 1, h: 1 };
      const point = this.local(event);
      const inside = (value: number) => Math.min(1, Math.max(0, value));
      return {
        x: inside(((point.x - this.view.x) / this.view.s - rect.x) / rect.w),
        y: inside(((point.y - this.view.y) / this.view.s - rect.y) / rect.h),
      };
    },
    onDrawDown(event: PointerEvent) {
      if (!this.drawing || !this.layer || this.stroke) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
      const point = this.drawPoint(event);
      this.stroke = markRaw(this.layer.append({
        id: `${Date.now().toString(36)}-${(this.strokeSeq++).toString(36)}`,
        mode: this.pen.tool,
        color: this.pen.color,
        width: this.pen.width / Math.max(1, this.layer.pictureRect().h * this.view.s),
      }, [point]));
      this.queue(point);
    },
    onDrawMove(event: PointerEvent) {
      if (!this.stroke || !this.layer) {
        return;
      }
      event.preventDefault();
      const point = this.drawPoint(event);
      this.layer.append(this.stroke, [point]);
      this.queue(point);
    },
    onDrawUp() {
      if (this.stroke) {
        this.flush();
        this.stroke = null;
      }
    },
    // Batch outgoing points to about one message per animation frame.
    queue(point: { x: number; y: number }) {
      this.pending.push(round(point.x), round(point.y));
      if (!this.flushing) {
        this.flushing = true;
        requestAnimationFrame(() => this.flush());
      }
    },
    flush() {
      this.flushing = false;
      if (this.stroke && this.pending.length > 0) {
        this.$emit('stroke', this.stroke, this.pending);
        this.pending = [];
      }
    },
  },
  mounted() {
    const video = this.video();
    const stage = this.$refs.stage as HTMLElement;
    this.layer = markRaw(new AnnotationLayer(this.$refs.draw as HTMLCanvasElement, video));
    if (this.painted) {
      this.painter = markRaw(new FramePainter(video, this.$refs.paint as HTMLCanvasElement));
    }
    video.addEventListener('loadedmetadata', this.onPictureSize);
    video.addEventListener('resize', this.onPictureSize);
    video.addEventListener('pause', this.onPause);
    document.addEventListener('visibilitychange', this.onVisible);
    stage.addEventListener('wheel', this.onWheel, { passive: false });
    this.layer.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => {
        this.setView(this.view.x, this.view.y, this.view.s);
        this.sharpen();
      });
      this.observer.observe(stage);
    }
  },
  beforeUnmount() {
    this.painter?.stop();
    this.observer?.disconnect();
    document.removeEventListener('visibilitychange', this.onVisible);
    const video = this.video();
    video.removeEventListener('pause', this.onPause);
    video.srcObject = null;
  },
});
</script>

<style scoped>
.stage-view {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.stage-view.zoomed { cursor: grab; }
.stage-view.panning { cursor: grabbing; }

.picture { position: absolute; inset: 0; transform-origin: 0 0; }

.picture > * {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}

.picture .draw.active { pointer-events: auto; cursor: crosshair; touch-action: none; }

.zoom-chip {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 36px;
  padding: 0 8px 0 14px;
  border: 0;
  border-radius: 18px;
  background: rgba(20, 24, 31, .82);
  color: #fff;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
}
</style>
