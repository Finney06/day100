import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryLoader } from "@/components/story/StoryLoader";
import { isAddress, isUsername, shortAddress } from "@/lib/gnoland";
import { SAMPLES } from "@/lib/samples";

/** /u/g1…, /u/nym-alice123 and /u/@nym-alice123 all work. */
function read(raw: string) {
  const who = decodeURIComponent(raw).trim().toLowerCase().replace(/^@/, "");
  const sample = SAMPLES[who] ?? null;
  const valid = sample !== null || isAddress(who) || isUsername(who);
  return { who, sample, valid };
}

export async function generateMetadata({ params }: PageProps<"/u/[address]">): Promise<Metadata> {
  const { who, sample, valid } = read((await params).address);
  if (!valid) return { title: "Not a gno.land address" };
  const name = sample?.label ?? (isAddress(who) ? shortAddress(who) : `@${who}`);
  return {
    title: `${name}: first 100 days on gno.land`,
    description: `The first 100 days of ${name} on gno.land: first move, transactions, what they shipped and their persona.`,
  };
}

export default async function StoryPage({ params }: PageProps<"/u/[address]">) {
  const { who, sample, valid } = read((await params).address);
  if (!valid) notFound();
  return <StoryLoader who={who} sample={sample} />;
}
