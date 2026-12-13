/**
 * Static pixel art as one crisp SVG. For small sizes (wordmark, poster, favicon) where
 * separate blocks would show hairline seams.
 */
export function PixelSvg({
  rows,
  className,
  title,
  gap = 0,
}: {
  rows: readonly string[];
  className?: string;
  title?: string;
  /** Gap between blocks, as a share of one block (0 to 0.4). */
  gap?: number;
}) {
  const width = rows[0]?.length ?? 0;
  const inset = gap / 2;
  return (
    <svg
      viewBox={`0 0 ${width} ${rows.length}`}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      shapeRendering={gap ? undefined : "crispEdges"}
      fill="currentColor"
    >
      {rows.flatMap((row, r) =>
        [...row].map((ch, c) =>
          ch === "#" ? (
            <rect
              key={`${r}-${c}`}
              x={c + inset}
              y={r + inset}
              width={1 - gap}
              height={1 - gap}
              rx={gap ? 0.12 : 0}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
