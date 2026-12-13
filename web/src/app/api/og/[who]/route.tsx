// GET /api/og/<who>[?s=<token>]: the 1200x630 link-preview image for a story page.
//
// With a valid signed snapshot (see lib/share.ts) it draws the sharer's own card; sample
// stories draw from their built-in data; anything else gets the name on the glass-100
// backdrop. Nothing here reads the chain, so previews appear as fast as crawlers want them.
// Served as JPEG: WhatsApp skips preview images much over 300 KB, and Satori's PNGs of these
// gradients run 240-340 KB, while the JPEGs are under 100 KB.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { CardImage, NameImage } from "@/components/og/ShareImage";
import { gnolandDay, isAddress, isUsername, shortAddress } from "@/lib/gnoland";
import { pickPersona } from "@/lib/persona";
import { SAMPLES } from "@/lib/samples";
import { cardFromStats, openShare } from "@/lib/share";
import { peakHour, whoLabel } from "@/lib/story";

export const runtime = "nodejs";

type Weight = 300 | 400 | 500 | 600;
type Assets = { fonts: { name: string; data: Buffer; weight: Weight; style: "normal" }[]; backdrop: string };

let assets: Promise<Assets> | null = null;

/** Fonts and the backdrop, read once per server instance (retried if a read fails). */
function loadAssets(): Promise<Assets> {
  assets ??= (async () => {
    const dir = join(process.cwd(), "assets");
    const font = async (file: string, name: string, weight: Weight) => ({
      name,
      data: await readFile(join(dir, "fonts", file)),
      weight,
      style: "normal" as const,
    });
    const [light, regular, medium, semibold, mono, backdrop] = await Promise.all([
      font("FunnelDisplay-Light.ttf", "Funnel Display", 300),
      font("FunnelDisplay-Regular.ttf", "Funnel Display", 400),
      font("FunnelDisplay-Medium.ttf", "Funnel Display", 500),
      font("FunnelDisplay-SemiBold.ttf", "Funnel Display", 600),
      font("GeistMono-Medium.ttf", "Geist Mono", 500),
      readFile(join(dir, "og", "name-backdrop.jpg")),
    ]);
    return {
      fonts: [light, regular, medium, semibold, mono],
      backdrop: `data:image/jpeg;base64,${backdrop.toString("base64")}`,
    };
  })().catch((err) => {
    assets = null;
    throw err;
  });
  return assets;
}

export async function GET(req: Request, ctx: RouteContext<"/api/og/[who]">) {
  const who = decodeURIComponent((await ctx.params).who).trim().toLowerCase().replace(/^@/, "");
  const sample = SAMPLES[who] ?? null;
  if (!sample && !isAddress(who) && !isUsername(who)) return new Response("Not found", { status: 404 });

  let card = null;
  let label: string;
  if (sample) {
    const peak = peakHour(sample.hourHistogramUTC);
    card = cardFromStats(sample, peak, pickPersona(sample, peak).id, gnolandDay(new Date()));
    label = whoLabel(sample);
  } else {
    card = openShare(who, new URL(req.url).searchParams.get("s"));
    label = isAddress(who) ? shortAddress(who) : `@${who}`;
  }

  const { fonts, backdrop } = await loadAssets();
  const png = new ImageResponse(card ? <CardImage card={card} label={label} /> : <NameImage label={label} backdrop={backdrop} />, {
    width: 1200,
    height: 630,
    fonts,
  });
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer()))
    .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: "4:4:4" })
    .toBuffer();

  return new Response(new Uint8Array(jpeg), {
    headers: {
      "content-type": "image/jpeg",
      // A signed snapshot never changes, so its image can be cached for good.
      "cache-control":
        card && !sample
          ? "public, max-age=31536000, s-maxage=31536000, immutable"
          : "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
    },
  });
}
