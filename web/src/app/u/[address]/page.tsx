import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryLoader } from "@/components/story/StoryLoader";
import { gnolandDay, isAddress, isUsername, shortAddress } from "@/lib/gnoland";
import { PERSONAS, pickPersona } from "@/lib/persona";
import { SAMPLES } from "@/lib/samples";
import { cardFromStats, openShare, type ShareCard } from "@/lib/share";
import { fmt, peakHour, plural } from "@/lib/story";

/** /u/g1…, /u/nym-alice123 and /u/@nym-alice123 all work. */
function read(raw: string) {
  const who = decodeURIComponent(raw).trim().toLowerCase().replace(/^@/, "");
  const sample = SAMPLES[who] ?? null;
  const valid = sample !== null || isAddress(who) || isUsername(who);
  return { who, sample, valid };
}

/** "The Architect · 286 transactions · first move on Day 17 · 6 packages shipped" */
function summary(card: ShareCard): string {
  const parts = [PERSONAS[card.persona].name, `${fmt(card.tx)} ${plural(card.tx, "transaction")}`];
  if (card.firstDay !== null) parts.push(card.firstDay < 0 ? "first move before launch" : `first move on Day ${card.firstDay}`);
  if (card.builder) parts.push(`${fmt(card.a)} ${plural(card.a, "package")} shipped`);
  else if (card.a > 0) parts.push(`${fmt(card.a)} ${plural(card.a, "realm")} used`);
  return parts.join(" · ");
}

// Link previews: a link shared from a story carries a signed snapshot (?s=…, see lib/share.ts),
// so X, WhatsApp and Telegram show that card. Without one, the preview shows the name.
export async function generateMetadata({ params, searchParams }: PageProps<"/u/[address]">): Promise<Metadata> {
  const { who, sample, valid } = read((await params).address);
  if (!valid) return { title: "Not a gno.land address" };
  const name = sample?.label ?? (isAddress(who) ? shortAddress(who) : `@${who}`);

  const raw = (await searchParams).s;
  const token = typeof raw === "string" ? raw : null;
  let card: ShareCard | null = null;
  if (sample) {
    const peak = peakHour(sample.hourHistogramUTC);
    card = cardFromStats(sample, peak, pickPersona(sample, peak).id, gnolandDay(new Date()));
  } else {
    card = openShare(who, token);
  }

  const query = card && !sample && token ? `?s=${token}` : "";
  const image = `/api/og/${encodeURIComponent(who)}${query}`;
  const title = `${name}: first 100 days on gno.land`;
  const shareTitle = card ? `${name}: ${PERSONAS[card.persona].name}` : title;
  const description = card
    ? `${summary(card)}. Their first 100 days on gno.land, and a badge to claim.`
    : `The first 100 days of ${name} on gno.land: first move, transactions, what they shipped and their persona.`;
  const alt = card ? `${name}'s Day 100 card: ${PERSONAS[card.persona].name}` : title;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "Day 100",
      url: `/u/${encodeURIComponent(who)}${query}`,
      title: shareTitle,
      description,
      images: [{ url: image, width: 1200, height: 630, alt, type: "image/jpeg" }],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: [{ url: image, alt }] },
  };
}

export default async function StoryPage({ params }: PageProps<"/u/[address]">) {
  const { who, sample, valid } = read((await params).address);
  if (!valid) notFound();
  return <StoryLoader who={who} sample={sample} />;
}
