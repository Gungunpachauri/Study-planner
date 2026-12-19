import { useEffect, useState } from 'react';

/** Shows a note's formatted text. With `recall`, highlights are covered until you tap them. */
export function NoteView({ html, recall }: { html: string; recall?: boolean }) {
  const [safe, setSafe] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    import('./schema').then((m) => live && setSafe(m.cleanHtml(html)));
    return () => {
      live = false;
    };
  }, [html]);

  return (
    <div
      key={String(recall)} // covers everything again when recall is switched
      className={`rich view ${recall ? 'recall' : ''}`}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        if (el.closest('a')) e.stopPropagation();
        const mark = recall && el.closest('mark');
        if (mark) {
          e.stopPropagation();
          mark.classList.toggle('shown');
        }
      }}
      dangerouslySetInnerHTML={{ __html: safe ?? '' }}
    />
  );
}
