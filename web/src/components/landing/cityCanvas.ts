/**
 * Draws the network city on a 2D canvas: a glass plate with one tower per day, seen from
 * above at an angle. It used to be ~470 CSS 3D layers, which integrated graphics had to
 * composite on every frame of a scroll or a mouse lean; a canvas is one layer, and it only
 * redraws while something moves (the towers rising, a lean easing, a focus lifting).
 *
 * The view matches the CSS original: the plate turned TURN degrees and tilted TILT degrees
 * back, under a weak perspective, with the pointer leaning both a little.
 */

type Pt = [number, number];

export interface CityOptions {
  /** Transactions per mainnet day, index 0 = Day 0. */
  days: number[];
  /** Today's index; later days are flat glass tiles. */
  today: number;
  /** The busiest day's count, for scaling heights. */
  top: number;
  /**
   * Called after every frame with the view's angles (degrees) and today's top outline (the
   * roof, or the flat tile), so plain-CSS overlays can follow the canvas: the light that
   * sweeps the plate and today's pulse animate on the compositor without redrawing it.
   */
  onView?: (view: { turn: number; tilt: number; today: Pt[] | null }) => void;
}

export type { Pt };

export interface City {
  /** Raise the towers: in order with a stagger, or all at once. */
  rise(instant: boolean): void;
  /** Lift and light one tower, or none. */
  setFocus(day: number | null): void;
  /** Lean the view: -1..1 on each axis, 0 is the resting angle. */
  lean(x: number, y: number): void;
  /** Which day's tower is under this point (CSS px within the canvas), front-most first. */
  hit(x: number, y: number): number | null;
  destroy(): void;
}

const CELLS = 100;
/** How far the canvas overhangs its box on each side, as a share of the box. */
export const BLEED = 0.15;

/** Tallest tower, in CSS px. Heights follow a square-root scale: busy days stand out, quiet ones still show. */
const MAX_H = 150;
const TURN = -40;
const TURN_SPAN = 8;
const TILT = 56;
const TILT_SPAN = 4;
const PERSPECTIVE = 2400;
const RISE_MS = 1100;
const STAGGER_MS = 12;
const FOCUS_LIFT = 10;

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4);

export function createCity(canvas: HTMLCanvasElement, o: CityOptions): City {
  // Drawn on the CPU (willReadFrequently turns off GPU acceleration for this canvas): on
  // laptops with integrated graphics the GPU is already busy drawing the page, while the
  // processor sits mostly idle, and a few hundred small shapes are quick for it.
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const heightOf = (n: number) => (n > 0 ? Math.round(6 + (MAX_H - 6) * Math.sqrt(n / Math.max(1, o.top))) : 0);
  const target = Array.from({ length: CELLS }, (_, d) => (d <= o.today ? heightOf(o.days[d] ?? 0) : 0));
  const share = Array.from({ length: CELLS }, (_, d) => (o.days[d] ?? 0) / Math.max(1, o.top));

  let W = 0;
  let H = 0;
  let dpr = 1;
  let riseAt: number | null = null;
  let instant = false;
  let focus: number | null = null;
  const lift = new Float32Array(CELLS);
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  let raf = 0;
  /** What was drawn last, front-most last: the shapes to test the pointer against. */
  let shapes: { day: number; polys: Pt[][] }[] = [];
  /** Roofs that nearer towers cover completely, front-most last. Pointing at one picks it. */
  let hidden: { day: number; roof: Pt[] }[] = [];

  const frame = (now: number) => {
    raf = 0;
    if (draw(now)) raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    // The canvas overhangs its box by BLEED on every side, so glows and tall towers fade
    // out instead of being cut off by a hard edge. All drawing stays in box coordinates.
    const r = canvas.getBoundingClientRect();
    W = r.width / (1 + 2 * BLEED);
    H = r.height / (1 + 2 * BLEED);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    draw(performance.now());
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  /** Draws one frame. Returns true while anything is still moving. */
  function draw(now: number): boolean {
    if (!ctx || W < 2 || H < 2) return false;
    let moving = false;

    tilt.x += (tilt.tx - tilt.x) * 0.09;
    tilt.y += (tilt.ty - tilt.y) * 0.09;
    if (Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.002) moving = true;
    else {
      tilt.x = tilt.tx;
      tilt.y = tilt.ty;
    }
    for (let d = 0; d < CELLS; d++) {
      const want = d === focus ? FOCUS_LIFT : 0;
      if (Math.abs(want - lift[d]) > 0.05) {
        lift[d] += (want - lift[d]) * 0.25;
        moving = true;
      } else lift[d] = want;
    }

    const rz = ((TURN + TURN_SPAN * tilt.x) * Math.PI) / 180;
    const rx = ((TILT - TILT_SPAN * tilt.y) * Math.PI) / 180;
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    // The plate is 70% of the width, its top edge 9% down, as in the CSS layout.
    const S = W * 0.7;
    const ox = W / 2;
    const oy = H * 0.09 + S / 2;
    const gap = 0.032 * S;
    const cell = (S - 9 * gap) / 10;

    // Same order as CSS "rotateX(rx) rotateZ(rz)": turn in the plane, then tilt back.
    const proj = (x: number, y: number, z: number): Pt => {
      const x1 = x * cz - y * sz;
      const y1 = x * sz + y * cz;
      const y2 = y1 * cx - z * sx;
      const z2 = y1 * sx + z * cx;
      const k = PERSPECTIVE / (PERSPECTIVE - z2);
      return [ox + x1 * k, oy + y2 * k];
    };
    /** How much a wall facing (nx, ny) turns toward the viewer; above 0 means visible. */
    const facing = (nx: number, ny: number) => (nx * sz + ny * cz) * sx;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(W * BLEED, H * BLEED);

    // The glass plate, on a soft mint glow (a gradient, not a shadow blur: far cheaper to redraw).
    const half = S / 2 + 0.06 * S;
    const plate = roundedRect(-half, -half, half * 2, half * 2, 30).map(([x, y]) => proj(x, y, -1));
    const centre = proj(0, 0, -1);
    const aura = ctx.createRadialGradient(centre[0], centre[1], S * 0.2, centre[0], centre[1], S * 0.9);
    aura.addColorStop(0, "rgba(30,222,168,0.10)");
    aura.addColorStop(1, "rgba(30,222,168,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(-W * BLEED, -H * BLEED, W * (1 + 2 * BLEED), H * (1 + 2 * BLEED));
    path(ctx, plate);
    const a = proj(-half, -half, -1);
    const b = proj(half, half, -1);
    const pg = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    pg.addColorStop(0, "rgba(255,255,255,0.10)");
    pg.addColorStop(0.5, "rgba(255,255,255,0.02)");
    pg.addColorStop(1, "rgba(122,94,255,0.08)");
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Back to front, so nearer towers cover farther ones.
    const order = Array.from({ length: CELLS }, (_, d) => {
      const x = -S / 2 + (d % 10) * (cell + gap) + cell / 2;
      const y = -S / 2 + Math.floor(d / 10) * (cell + gap) + cell / 2;
      return { d, depth: (x * sz + y * cz) * sx };
    }).sort((p, q) => p.depth - q.depth);

    const walls: [number, number][] = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    const seen = walls.filter(([nx, ny]) => facing(nx, ny) > 0);
    const drawn: typeof shapes = [];
    let todayTop: Pt[] | null = null;

    // The focused tower's outline on screen: nearer towers that overlap it turn see-through,
    // so a day in the back row can still be read.
    const boxOf = (d: number, h: number) => {
      const x0 = -S / 2 + (d % 10) * (cell + gap);
      const y0 = -S / 2 + Math.floor(d / 10) * (cell + gap);
      const pts = [0, h].flatMap((z) => [proj(x0, y0, z), proj(x0 + cell, y0, z), proj(x0, y0 + cell, z), proj(x0 + cell, y0 + cell, z)]);
      const xs = pts.map((q) => q[0]);
      const ys = pts.map((q) => q[1]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    };
    const fb = focus !== null && target[focus] > 0 ? boxOf(focus, lift[focus] + target[focus]) : null;
    let pastFocus = false;

    for (const { d } of order) {
      ctx.globalAlpha = 1;
      if (fb && pastFocus && target[d] > 0) {
        const b = boxOf(d, lift[d] + target[d]);
        if (b[0] < fb[2] && b[2] > fb[0] && b[1] < fb[3] && b[3] > fb[1]) ctx.globalAlpha = 0.2;
      }
      if (d === focus) pastFocus = true;
      const x0 = -S / 2 + (d % 10) * (cell + gap);
      const y0 = -S / 2 + Math.floor(d / 10) * (cell + gap);
      const x1 = x0 + cell;
      const y1 = y0 + cell;
      const full = target[d];
      const isToday = d === o.today;

      if (full === 0) {
        // A day still to come (or with no activity): a flat glass tile.
        const tile = roundedRect(x0, y0, cell, cell, cell * 0.22).map(([x, y]) => proj(x, y, 0.5));
        path(ctx, tile);
        ctx.fillStyle = "rgba(255,255,255,0.025)";
        ctx.fill();
        ctx.strokeStyle = isToday ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.10)";
        ctx.lineWidth = 1;
        ctx.stroke();
        drawn.push({ day: d, polys: [tile] });
        if (isToday) todayTop = tile;
        continue;
      }

      let grown = full;
      if (riseAt === null) grown = 0;
      else if (!instant) {
        const k = easeOut((now - riseAt - d * STAGGER_MS) / RISE_MS);
        grown = full * k;
        if (k < 1) moving = true;
      }
      const k = share[d];
      const z0 = lift[d];
      const z1 = z0 + grown;
      const polys: Pt[][] = [];

      if (grown >= 1) {
        const alpha = 0.28 + 0.5 * k;
        for (const [nx, ny] of seen) {
          // Each wall: the cell edge it stands on, from base to roof.
          const [ex0, ey0, ex1, ey1] =
            ny === -1 ? [x0, y0, x1, y0] : ny === 1 ? [x0, y1, x1, y1] : nx === -1 ? [x0, y0, x0, y1] : [x1, y0, x1, y1];
          const wall = [proj(ex0, ey0, z0), proj(ex1, ey1, z0), proj(ex1, ey1, z1), proj(ex0, ey0, z1)];
          const base = proj((ex0 + ex1) / 2, (ey0 + ey1) / 2, z0);
          const top = proj((ex0 + ex1) / 2, (ey0 + ey1) / 2, z1);
          const g = ctx.createLinearGradient(base[0], base[1], top[0], top[1]);
          g.addColorStop(0, `rgba(8,120,92,${(alpha + 0.2).toFixed(3)})`);
          g.addColorStop(1, `rgba(94,242,194,${alpha.toFixed(3)})`);
          path(ctx, wall);
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.13)";
          ctx.lineWidth = 1;
          ctx.stroke();
          polys.push(wall);
        }
      }

      // The lit roof, with its glow.
      const roof = [proj(x0, y0, z1), proj(x1, y0, z1), proj(x1, y1, z1), proj(x0, y1, z1)];
      const mid = proj((x0 + x1) / 2, (y0 + y1) / 2, z1);
      const span = Math.hypot(roof[2][0] - roof[0][0], roof[2][1] - roof[0][1]);
      const focused = d === focus;
      // A halo just past the roof's edges, like the CSS box-shadow it replaces: plain
      // alpha, so neighbouring halos don't add up into a haze.
      const edge = span * 0.42;
      const reach = edge + (focused ? 34 : 4 + 14 * k);
      const glow = ctx.createRadialGradient(mid[0], mid[1], edge, mid[0], mid[1], reach);
      glow.addColorStop(0, focused ? "rgba(255,255,255,0.6)" : `rgba(80,240,190,${(0.16 + 0.2 * k).toFixed(3)})`);
      glow.addColorStop(1, "rgba(80,240,190,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mid[0], mid[1], reach, 0, Math.PI * 2);
      ctx.fill();

      path(ctx, roof);
      if (focused) ctx.fillStyle = "#ffffff";
      else {
        const hot = proj(x0 + 0.3 * cell, y0 + 0.2 * cell, z1);
        const rg = ctx.createRadialGradient(hot[0], hot[1], 0, hot[0], hot[1], span * 0.95);
        rg.addColorStop(0, `rgba(240,255,250,${(0.5 + 0.45 * k).toFixed(3)})`);
        rg.addColorStop(0.42, `rgba(108,246,206,${(0.55 + 0.4 * k).toFixed(3)})`);
        rg.addColorStop(1, "rgba(20,192,142,0.9)");
        ctx.fillStyle = rg;
      }
      ctx.fill();
      ctx.strokeStyle = isToday ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.55)";
      ctx.lineWidth = isToday ? 1.5 : 1;
      ctx.stroke();
      polys.push(roof);
      drawn.push({ day: d, polys });
      if (isToday) todayTop = roof;
    }

    ctx.globalAlpha = 1;
    shapes = drawn;
    // A hidden day stays pickable while focused, even once its lift peeks it out.
    const wasHidden = new Set(hidden.map((h) => h.day));
    hidden = [];
    drawn.forEach((sh, i) => {
      const roof = sh.polys[sh.polys.length - 1];
      const c: Pt = [roof.reduce((a, q) => a + q[0], 0) / roof.length, roof.reduce((a, q) => a + q[1], 0) / roof.length];
      const covered = drawn.slice(i + 1).some((later) => later.polys.some((q) => inside(q, c[0], c[1])));
      if (covered || (sh.day === focus && wasHidden.has(sh.day))) hidden.push({ day: sh.day, roof });
    });
    o.onView?.({ turn: TURN + TURN_SPAN * tilt.x, tilt: TILT - TILT_SPAN * tilt.y, today: todayTop });
    return moving;
  }

  return {
    rise(all) {
      instant = all;
      riseAt = performance.now();
      wake();
    },
    setFocus(day) {
      focus = day;
      wake();
    },
    lean(x, y) {
      tilt.tx = Math.max(-1, Math.min(1, x));
      tilt.ty = Math.max(-1, Math.min(1, y));
      wake();
    },
    hit(x, y) {
      for (let i = hidden.length - 1; i >= 0; i--) {
        if (inside(hidden[i].roof, x, y)) return hidden[i].day;
      }
      for (let i = shapes.length - 1; i >= 0; i--) {
        if (shapes[i].polys.some((p) => inside(p, x, y))) return shapes[i].day;
      }
      return null;
    },
    destroy() {
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    },
  };
}

function path(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

/** A rounded rectangle's outline as points, so it can be projected like everything else. */
function roundedRect(x: number, y: number, w: number, h: number, r: number): Pt[] {
  const rr = Math.min(r, w / 2, h / 2);
  const pts: Pt[] = [];
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 5; i++) {
      const t = from + (i / 5) * (Math.PI / 2);
      pts.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr]);
    }
  };
  corner(x + w - rr, y + rr, -Math.PI / 2);
  corner(x + w - rr, y + h - rr, 0);
  corner(x + rr, y + h - rr, Math.PI / 2);
  corner(x + rr, y + rr, Math.PI);
  return pts;
}

/** Even-odd point-in-polygon test. */
function inside(poly: Pt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
