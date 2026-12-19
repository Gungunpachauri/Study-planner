/** Where a sticker can show up in the app. */
export const SPOTS = [
  { id: 'face', label: 'Study buddy', hint: 'Top corner and chat. Also fills any empty spot' },
  { id: 'hello', label: 'Today', hint: 'Says hi on the Today page' },
  { id: 'focus', label: 'Focus timer', hint: 'Keeps you company' },
  { id: 'break', label: 'Break time', hint: 'Rests with you' },
  { id: 'done', label: 'Task finished', hint: 'Jumps up to celebrate' },
  { id: 'empty', label: 'Empty pages', hint: 'Waits for you' },
] as const;
export type Spot = (typeof SPOTS)[number]['id'];
export type Stickers = Partial<Record<Spot, string>>;

/** The sticker for a spot; the study buddy's picture stands in for empty spots. */
export const stickerFor = (stickers: Stickers | undefined, spot: Spot) => stickers?.[spot] ?? stickers?.face;

/** Moving pictures are kept exactly as they are, so they need a limit. */
const MAX_MOVING = 5_000_000;
const MAX_STILL = 700_000;

/** What a file really is, whatever its name says. Null when it is not a picture we can show. */
export function pictureKind(b: Uint8Array): { type: string; moving: boolean } | null {
  const text = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (/^GIF8[79]a$/.test(text(0, 6))) return { type: 'image/gif', moving: true };
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return { type: 'image/webp', moving: text(12, 16) === 'VP8X' && (b[20] & 2) > 0 };
  if (text(1, 4) === 'PNG') return { type: 'image/png', moving: text(0, 4096).includes('acTL') };
  if (b[0] === 0xff && b[1] === 0xd8) return { type: 'image/jpeg', moving: false };
  return null;
}

/**
 * Makes the plain white background around a drawing see-through, working in from
 * the edges so white parts inside the outline stay. Returns the box that is left.
 */
export function cutOut(px: Uint8ClampedArray, w: number, h: number): { x: number; y: number; w: number; h: number } | null {
  const clear = (i: number) => px[i * 4 + 3] < 16;
  const pale = (i: number) => px[i * 4] > 238 && px[i * 4 + 1] > 238 && px[i * 4 + 2] > 238;
  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  if (corners.every((i) => !clear(i) && pale(i))) {
    const todo: number[] = [];
    const seen = new Uint8Array(w * h);
    const visit = (i: number) => {
      if (seen[i] || !pale(i)) return;
      seen[i] = 1;
      px[i * 4 + 3] = 0;
      todo.push(i);
    };
    for (let x = 0; x < w; x++) {
      visit(x);
      visit((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      visit(y * w);
      visit(y * w + w - 1);
    }
    while (todo.length) {
      const i = todo.pop()!;
      const x = i % w;
      if (x > 0) visit(i - 1);
      if (x < w - 1) visit(i + 1);
      if (i >= w) visit(i - w);
      if (i < w * (h - 1)) visit(i + w);
    }
  }
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let i = 0; i < w * h; i++) {
    if (clear(i)) continue;
    const x = i % w;
    const y = Math.floor(i / w);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function draw(source: CanvasImageSource, from: { x: number; y: number; w: number; h: number }, scale: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(from.w * scale));
  canvas.height = Math.max(1, Math.round(from.h * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, from.x, from.y, from.w, from.h, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

/** Gets a chosen file ready: moving ones stay untouched, still ones are cut out and made small. */
export async function prepareSticker(file: Blob): Promise<Blob> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = pictureKind(bytes);
  if (!kind) throw new Error('That is not a picture I can use. Try a GIF, PNG, WebP or JPG.');
  const blob = new Blob([bytes], { type: kind.type });
  const img = await createImageBitmap(blob).catch(() => {
    throw new Error('This picture could not be opened. Try another one.');
  });
  if (kind.moving) {
    img.close();
    if (blob.size > MAX_MOVING) throw new Error(`This GIF is ${(blob.size / 1e6).toFixed(1)} MB. Pick one under 5 MB.`);
    return blob;
  }
  const full = draw(img, { x: 0, y: 0, w: img.width, h: img.height }, Math.min(1, 900 / Math.max(img.width, img.height)));
  img.close();
  const data = full.ctx.getImageData(0, 0, full.canvas.width, full.canvas.height);
  const box = cutOut(data.data, full.canvas.width, full.canvas.height);
  if (!box) throw new Error('This picture looks empty. Try another one.');
  full.ctx.putImageData(data, 0, 0);
  for (const side of [480, 320, 200]) {
    const { canvas } = draw(full.canvas, box, Math.min(1, side / Math.max(box.w, box.h)));
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (out && out.size <= MAX_STILL) return out;
  }
  throw new Error('This picture is too big. Try a smaller one.');
}
