const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
export const isPictureId = (x: unknown): x is string => typeof x === 'string' && new RegExp(`^${ID}$`).test(x);

/** The ids of all pictures in some note HTML. */
export const picturesIn = (html = ''): string[] => [...html.matchAll(new RegExp(`data-picture="(${ID})"`, 'g'))].map((m) => m[1]);

/** Swaps pictures for [[picture 1]], so the AI can move them but never loses or sees them. */
export function hidePictures(html: string): { html: string; pictures: string[] } {
  const pictures: string[] = [];
  const out = html.replace(/<img\b[^>]*\bdata-picture="[^"]*"[^>]*>/g, (img) => `<p>[[picture ${pictures.push(img)}]]</p>`);
  return { html: out, pictures };
}

/** Puts the pictures back. Any that were dropped go at the end. */
export function showPictures(html: string, pictures: string[]): string {
  const used = new Set<number>();
  const put = (all: string, n: string) => {
    const i = Number(n) - 1;
    if (!pictures[i]) return all;
    if (used.has(i)) return '';
    used.add(i);
    return pictures[i];
  };
  const out = html.replace(/<p>\s*\[\[picture (\d+)\]\]\s*<\/p>/gi, put).replace(/\[\[picture (\d+)\]\]/gi, put);
  return out + pictures.filter((_, i) => !used.has(i)).join('');
}

/** Firestore takes at most 1 MB at a time; this leaves room. */
export const MAX_BYTES = 700_000;
const MAX_SIDE = 1600;

const open = (file: Blob) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This picture could not be opened. Try a JPG or PNG.'));
    };
    img.src = url;
  });

/** A smaller copy that still reads well. Redrawing it also removes hidden data such as the location. */
export async function shrinkPicture(file: Blob): Promise<Blob> {
  const img = await open(file);
  const w = img.naturalWidth || 800;
  const h = img.naturalHeight || 600;
  for (const side of [MAX_SIDE, 1200, 900, 600]) {
    const scale = Math.min(1, side / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d')!;
    const save = (type: string, quality: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.7]) {
      let blob = await save('image/webp', quality);
      if (blob?.type !== 'image/webp') {
        // Safari cannot write WebP. JPG has no see-through parts, so those turn white.
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        blob = await save('image/jpeg', quality);
      }
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
  }
  throw new Error('This picture is too big. Try a smaller one.');
}
