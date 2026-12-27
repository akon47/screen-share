// iOS / iPadOS browsers (all WebKit) can decode a WebRTC video perfectly and still
// leave the <video> element black. A page has no way to notice, so on those devices
// the decoded frames are always drawn onto a canvas that lies over the element.

export function needsFramePainter(): boolean {
  return /Apple/.test(navigator.vendor || '') && navigator.maxTouchPoints > 1;
}

// A still picture sends few frames; repaint now and then so that nothing stays stale.
const IDLE_REPAINT_MS = 250;

export class FramePainter {
  private readonly context: CanvasRenderingContext2D | null;
  private run = 0;
  private dirty = false;
  private paintedAt = 0;

  constructor(private readonly video: HTMLVideoElement, private readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d', { alpha: false });
  }

  start(): void {
    const run = ++this.run;
    const video = this.video as any;
    if (video.requestVideoFrameCallback) {
      const arm = () => video.requestVideoFrameCallback(() => {
        if (run === this.run) {
          this.dirty = true;
          arm();
        }
      });
      arm();
    }
    const step = (now: number) => {
      if (run !== this.run) {
        return;
      }
      requestAnimationFrame(step);
      if (this.dirty || !video.requestVideoFrameCallback || now - this.paintedAt > IDLE_REPAINT_MS) {
        this.paint(now);
      }
    };
    requestAnimationFrame(step);
  }

  stop(): void {
    this.run++;
  }

  private paint(now: number): void {
    const { videoWidth: width, videoHeight: height } = this.video;
    if (!this.context || !width || !height || this.video.readyState < 2) {
      return;
    }
    // Assigning a size clears the canvas, so only do it on a real change.
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.context.drawImage(this.video, 0, 0, width, height);
    this.dirty = false;
    this.paintedAt = now;
  }
}
