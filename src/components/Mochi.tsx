import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { hearts } from '../lib/fx';
import { type Spot, stickerFor } from '../lib/stickers';
import { showPicture } from '../store/pictures';
import { useStore } from '../store/store';

export type Mood = 'happy' | 'cheer' | 'sleep' | 'think' | 'wink';

interface Props {
  mood?: Mood;
  size?: number;
  className?: string;
  /** Which of your own stickers to show here, if you added any. */
  spot?: Spot;
  /** Tapping makes it jump, with hearts. */
  playful?: boolean;
}

/** Your own sticker for this spot, or Mochi the study cat. */
export function Mochi({ mood = 'happy', size = 80, className = '', spot = 'face', playful }: Props) {
  const id = useStore((s) => stickerFor(s.settings.stickers, spot));
  const [jumps, setJumps] = useState(0);
  const cat = <Cat mood={mood} size={size} />;
  const play = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    hearts(r.left + r.width / 2, r.top + r.height / 3);
    setJumps((n) => n + 1);
  };
  return (
    <span
      className={`mochi ${className}`}
      style={{ '--size': `${size}px` } as CSSProperties}
      onClick={playful ? (e) => play(e.currentTarget) : undefined}
      aria-hidden="true"
    >
      <span key={jumps} className={`mochi-in ${jumps ? 'jump' : ''}`}>
        {id ? <MySticker key={id} id={id}>{cat}</MySticker> : cat}
      </span>
    </span>
  );
}

/** One of your own stickers. Shows `children` until it is on this device. */
export function MySticker({ id, children }: { id: string; children?: ReactNode }) {
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => (img.current ? showPicture(img.current, id) : undefined), [id]);
  return (
    <>
      {!loaded && children}
      <img ref={img} className="my-sticker" hidden={!loaded} onLoad={() => setLoaded(true)} alt="" draggable={false} />
    </>
  );
}

/** Mochi, drawn in SVG so it scales and follows the theme. */
function Cat({ mood, size }: { mood: Mood; size: number }) {
  const line = 'var(--mochi-line)';
  return (
    <svg className="cat" width={size} height={size * 0.92} viewBox="0 0 120 110">
      {/* ears */}
      <g className="cat-ears">
      <path d="M22 44 L26 8 Q28 4 32 7 L54 26 Z" fill="var(--mochi-fur)" stroke={line} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M98 44 L94 8 Q92 4 88 7 L66 26 Z" fill="var(--mochi-fur)" stroke={line} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M29 34 L31 15 L45 27 Z" fill="var(--mochi-ear)" />
      <path d="M91 34 L89 15 L75 27 Z" fill="var(--mochi-ear)" />
      </g>
      {/* head */}
      <ellipse cx="60" cy="64" rx="47" ry="39" fill="var(--mochi-fur)" stroke={line} strokeWidth="3.2" />
      {/* bow */}
      <g transform="translate(86 22) rotate(18)">
        <path d="M0 0 L-13 -8 Q-16 0 -13 8 Z" fill="var(--mochi-bow)" stroke={line} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M0 0 L13 -8 Q16 0 13 8 Z" fill="var(--mochi-bow)" stroke={line} strokeWidth="2.4" strokeLinejoin="round" />
        <circle r="3.6" fill="var(--mochi-bow)" stroke={line} strokeWidth="2.4" />
      </g>
      {/* cheeks */}
      <ellipse cx="31" cy="76" rx="8" ry="5" fill="var(--mochi-blush)" />
      <ellipse cx="89" cy="76" rx="8" ry="5" fill="var(--mochi-blush)" />
      {/* eyes */}
      {mood === 'happy' && (
        <g fill={line} className="cat-eyes">
          <ellipse cx="42" cy="63" rx="5" ry="6" />
          <ellipse cx="78" cy="63" rx="5" ry="6" />
          <circle cx="44" cy="60.5" r="1.8" fill="#fff" />
          <circle cx="80" cy="60.5" r="1.8" fill="#fff" />
        </g>
      )}
      {mood === 'cheer' && (
        <g fill="none" stroke={line} strokeWidth="3.4" strokeLinecap="round">
          <path d="M35 65 Q42 56 49 65" />
          <path d="M71 65 Q78 56 85 65" />
        </g>
      )}
      {mood === 'wink' && (
        <g>
          <ellipse cx="42" cy="63" rx="5" ry="6" fill={line} />
          <circle cx="44" cy="60.5" r="1.8" fill="#fff" />
          <path d="M71 63 Q78 58 85 63" fill="none" stroke={line} strokeWidth="3.4" strokeLinecap="round" />
        </g>
      )}
      {mood === 'sleep' && (
        <g fill="none" stroke={line} strokeWidth="3.4" strokeLinecap="round">
          <path d="M35 63 Q42 69 49 63" />
          <path d="M71 63 Q78 69 85 63" />
        </g>
      )}
      {mood === 'think' && (
        <g fill={line}>
          <ellipse cx="44" cy="60" rx="4.6" ry="5.6" />
          <ellipse cx="80" cy="60" rx="4.6" ry="5.6" />
          <circle cx="45.6" cy="57.6" r="1.6" fill="#fff" />
          <circle cx="81.6" cy="57.6" r="1.6" fill="#fff" />
        </g>
      )}
      {/* mouth */}
      {mood === 'cheer' ? (
        <path d="M52 74 Q60 86 68 74 Z" fill="var(--mochi-mouth)" stroke={line} strokeWidth="2.8" strokeLinejoin="round" />
      ) : mood === 'think' ? (
        <ellipse cx="60" cy="77" rx="3.2" ry="3.8" fill="var(--mochi-mouth)" stroke={line} strokeWidth="2.4" />
      ) : (
        <path d="M52 74 Q56 79 60 74 Q64 79 68 74" fill="none" stroke={line} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {/* whiskers */}
      <g stroke={line} strokeWidth="2.2" strokeLinecap="round" opacity="0.55">
        <path d="M14 66 L4 63" />
        <path d="M14 72 L5 74" />
        <path d="M106 66 L116 63" />
        <path d="M106 72 L115 74" />
      </g>
      {mood === 'sleep' && (
        <text x="100" y="40" fontSize="16" fontWeight="700" fill={line} fontFamily="var(--display)">z</text>
      )}
      {mood === 'cheer' && (
        <g fill="var(--mochi-spark)">
          <path d="M8 30 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 z" />
          <path d="M108 92 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 z" />
        </g>
      )}
    </svg>
  );
}

/** Mochi with a speech bubble. */
export function MochiSays({ children, mood = 'happy', size = 72 }: { children: ReactNode; mood?: Mood; size?: number }) {
  return (
    <div className="mochi-says">
      <Mochi mood={mood} size={size} spot="hello" playful />
      <div className="bubble">{children}</div>
    </div>
  );
}
