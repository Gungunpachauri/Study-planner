import { useEffect, useRef, useState } from 'react';
import { htmlToText } from '../../lib/html';
import { showPicture } from '../../store/pictures';
import { Sheet } from '../kit';

/** Shows a note's formatted text. With `recall`, highlights are covered until you tap them. */
export function NoteView({ html, recall }: { html: string; recall?: boolean }) {
  const [safe, setSafe] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    import('./schema')
      .then((m) => live && setSafe(m.cleanHtml(html)))
      .catch((e) => console.error('Could not load note formatting', e)); // the plain text stays
    return () => {
      live = false;
    };
  }, [html]);

  // The HTML only has picture ids; the pictures themselves come from this device.
  useEffect(() => {
    const stops = [...(box.current?.querySelectorAll<HTMLImageElement>('img[data-picture]') ?? [])].map((img) => showPicture(img, img.dataset.picture!));
    return () => stops.forEach((stop) => stop());
  }, [safe, recall]);

  // The formatting code loads once; show the words right away.
  if (safe === null) return <div className="rich view" style={{ whiteSpace: 'pre-wrap' }}>{htmlToText(html)}</div>;

  return (
    <>
      <NoteHtml
        key={String(recall)} // covers everything again when recall is switched
        html={safe}
        recall={recall}
        boxRef={box}
        openPicture={setOpen}
      />
      {open && (
        <Sheet wide title="Picture" onClose={() => setOpen(null)}>
          <PictureById id={open} className="picture-big" />
        </Sheet>
      )}
    </>
  );
}

function NoteHtml({ html, recall, boxRef, openPicture }: { html: string; recall?: boolean; boxRef: React.RefObject<HTMLDivElement | null>; openPicture: (id: string) => void }) {
  // The same object every time, so React leaves loaded pictures and uncovered words alone.
  const [inner] = useState({ current: { __html: html } });
  if (inner.current.__html !== html) inner.current = { __html: html };
  return (
    <div
      ref={boxRef}
      className={`rich view ${recall ? 'recall' : ''}`}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        if (el.closest('a')) e.stopPropagation();
        const mark = recall && el.closest('mark');
        if (mark) {
          e.stopPropagation();
          mark.classList.toggle('shown');
        }
        if (el instanceof HTMLImageElement && el.dataset.picture && !el.classList.contains('missing')) {
          e.stopPropagation();
          openPicture(el.dataset.picture);
        }
      }}
      dangerouslySetInnerHTML={inner.current}
    />
  );
}

/** One picture from this device. */
export function PictureById({ id, className }: { id: string; className?: string }) {
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => (img.current ? showPicture(img.current, id) : undefined), [id]);
  return <img ref={img} className={className} alt="Picture in note" />;
}
