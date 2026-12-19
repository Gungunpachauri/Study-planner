const SHAPES = {
  heart: 'M12 20C4 14 3 9 5 6.5C7 4 10.5 4.5 12 8C13.5 4.5 17 4 19 6.5C21 9 20 14 12 20Z',
  star: 'M12 3L14.5 9L21 9.6L16 13.8L17.6 20.2L12 16.8L6.4 20.2L8 13.8L3 9.6L9.5 9Z',
  sparkle: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
};

/** Shape, colour, place from the left (%), size (px), seconds to cross the screen, head start (s). */
const ITEMS: [keyof typeof SHAPES, string, number, number, number, number][] = [
  ['heart', '--pink', 2, 26, 26, 0],
  ['sparkle', '--lemon', 14, 18, 34, 12],
  ['star', '--lav', 27, 20, 30, 21],
  ['heart', '--peach', 44, 16, 38, 6],
  ['sparkle', '--sky', 58, 20, 32, 27],
  ['heart', '--pink-d', 72, 18, 28, 15],
  ['star', '--lemon', 86, 22, 36, 3],
  ['heart', '--lav', 96, 26, 30, 19],
];

/** Small shapes drifting up behind the page. */
export function Floaties() {
  return (
    <div className="floaties" aria-hidden="true">
      {ITEMS.map(([shape, color, left, size, time, start], i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} style={{ left: `${left}%`, animationDuration: `${time}s`, animationDelay: `-${start}s` }}>
          <path d={SHAPES[shape]} fill={`var(${color})`} stroke="var(--line)" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );
}
