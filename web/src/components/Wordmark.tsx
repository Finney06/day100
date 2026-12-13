/** Where the nine keys sit in the 32x32 tile. */
const KEYS = [4.5, 13, 21.5];

/**
 * The Day 100 mark: a mint glass tile holding nine day keys, the last one lit, like the
 * 100 keys in the story where every key is a day. It's our own mark on purpose: gno.land's
 * logo would imply an official project, which the hackathon rules forbid.
 */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden focusable="false">
      <defs>
        <radialGradient id="d100-key" cx="30%" cy="16%" r="118%">
          <stop offset="0" stopColor="#e6fff7" />
          <stop offset="0.45" stopColor="#6cf0c8" />
          <stop offset="1" stopColor="#0f9a74" />
        </radialGradient>
        <linearGradient id="d100-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id="d100-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>
      <rect width="32" height="32" rx="8.5" fill="url(#d100-key)" />
      <rect x="2" y="1.5" width="28" height="13" rx="6.5" fill="url(#d100-shine)" opacity="0.55" />
      {KEYS.flatMap((y, row) =>
        KEYS.map((x, col) => {
          const n = row * 3 + col;
          if (n === 8) {
            return (
              <g key={n}>
                <rect x={x - 1} y={y - 1} width="8" height="8" rx="2.6" fill="#ffffff" opacity="0.9" filter="url(#d100-glow)" />
                <rect x={x} y={y} width="6" height="6" rx="1.9" fill="#ffffff" />
              </g>
            );
          }
          return <rect key={n} x={x} y={y} width="6" height="6" rx="1.9" fill="#03261c" opacity={0.5 + n * 0.055} />;
        }),
      )}
    </svg>
  );
}

/** The mark, then "Day 100". Sized by font size. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.4em] leading-none ${className}`} aria-label="Day 100">
      <LogoMark className="size-[1.25em] shrink-0 drop-shadow-[0_0.25em_0.6em_rgb(60_230_180/0.35)]" />
      <span aria-hidden className="font-display font-medium tracking-[-0.03em]">
        Day <span className="font-semibold text-mint-soft">100</span>
      </span>
    </span>
  );
}
