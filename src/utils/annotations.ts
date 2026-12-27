// A single pen/eraser stroke in normalized (0..1) coordinates relative to the shared
// picture, so that it lands on the same spot on every screen size. `width` is
// normalized to the picture height.
export interface Stroke {
  readonly id: string;
  readonly mode: 'pen' | 'eraser';
  readonly color: string;
  readonly width: number;
  readonly points: { x: number; y: number }[];
}

export interface Rect { x: number; y: number; w: number; h: number }

// iOS refuses canvases above 16 megapixels.
const MAX_CANVAS_PIXELS = 16_000_000;

export class AnnotationLayer {
  public readonly strokes: Stroke[] = [];
  private readonly byId = new Map<string, Stroke>();
  private readonly context: CanvasRenderingContext2D | null;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly video: HTMLVideoElement) {
    this.context = canvas.getContext('2d');
  }

  // Match the backing store to what is really shown: CSS size × device pixels × zoom.
  resize(zoom = 1): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!this.context || !width || !height) {
      return;
    }
    const wanted = (window.devicePixelRatio || 1) * Math.min(zoom, 4);
    const factor = Math.min(wanted, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));
    this.canvas.width = Math.max(1, Math.round(width * factor));
    this.canvas.height = Math.max(1, Math.round(height * factor));
    this.context.setTransform(factor, 0, 0, factor, 0, 0);
    this.redraw();
  }

  // Where the picture is inside the canvas (object-fit: contain), in CSS pixels.
  pictureRect(): Rect {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const { videoWidth, videoHeight } = this.video;
    if (!videoWidth || !videoHeight || !width || !height) {
      return { x: 0, y: 0, w: width, h: height };
    }
    const scale = Math.min(width / videoWidth, height / videoHeight);
    const w = videoWidth * scale;
    const h = videoHeight * scale;
    return { x: (width - w) / 2, y: (height - h) / 2, w, h };
  }

  append(stroke: Omit<Stroke, 'points'>, points: Stroke['points']): Stroke {
    let known = this.byId.get(stroke.id);
    if (!known) {
      known = { ...stroke, points: [] };
      this.byId.set(stroke.id, known);
      this.strokes.push(known);
    }
    const from = known.points.length;
    known.points.push(...points);
    this.draw(known, from);
    return known;
  }

  clear(): void {
    this.strokes.length = 0;
    this.byId.clear();
    this.redraw();
  }

  redraw(): void {
    this.context?.clearRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    this.strokes.forEach((stroke) => this.draw(stroke, 0));
  }

  // Draws the points from index `from` on, joined to the one before.
  private draw(stroke: Stroke, from: number): void {
    const context = this.context;
    if (!context || stroke.points.length === 0) {
      return;
    }
    const rect = this.pictureRect();
    const at = (index: number) => ({ x: rect.x + stroke.points[index].x * rect.w, y: rect.y + stroke.points[index].y * rect.h });
    context.save();
    context.globalCompositeOperation = stroke.mode === 'eraser' ? 'destination-out' : 'source-over';
    context.strokeStyle = context.fillStyle = stroke.color;
    context.lineWidth = Math.max(1, stroke.width * rect.h);
    context.lineCap = context.lineJoin = 'round';
    context.beginPath();
    if (stroke.points.length === 1) {
      const point = at(0);
      context.arc(point.x, point.y, context.lineWidth / 2, 0, Math.PI * 2);
      context.fill();
    } else {
      const start = Math.max(1, from);
      const first = at(start - 1);
      context.moveTo(first.x, first.y);
      for (let i = start; i < stroke.points.length; i++) {
        const point = at(i);
        context.lineTo(point.x, point.y);
      }
      context.stroke();
    }
    context.restore();
  }
}
