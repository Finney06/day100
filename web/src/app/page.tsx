import Link from "next/link";
import { GlassHundred } from "@/components/glass/GlassHundred";
import { AddressForm } from "@/components/landing/AddressForm";
import { PixelSvg } from "@/components/PixelSvg";
import { ActivityGrid } from "@/components/story/ActivityGrid";
import { Poster } from "@/components/story/Poster";
import { Wordmark } from "@/components/Wordmark";
import { gnolandDay } from "@/lib/gnoland";
import { networkSummary } from "@/lib/network-summary";
import { PERSONAS, pickPersona } from "@/lib/persona";
import { GLYPHS } from "@/lib/pixels";
import { SAMPLES } from "@/lib/samples";
import { compact, fmt, peakHour } from "@/lib/story";

// Rebuilt every hour, so "gno.land is N days old" stays true.
export const revalidate = 3600;

const RULES: { id: keyof typeof PERSONAS; rule: string }[] = [
  { id: "newcomer", rule: "Fewer than 3 transactions so far." },
  { id: "pioneer", rule: "First move in week one (Day 0 to 6), and 10 or more transactions." },
  { id: "architect", rule: "3 or more packages deployed, or 800+ lines of Gno." },
  { id: "regular", rule: "A 5-day streak, or 15 or more active days." },
  { id: "explorer", rule: "5 or more different realms called." },
  { id: "nightowl", rule: "Busiest hour between midnight and 5 AM, with 10+ transactions." },
  { id: "wanderer", rule: "Everyone else. A little of everything." },
];

const STEPS = [
  {
    title: "Reads the chain",
    body: "Every transaction your address signed on gno.land mainnet and the Onyx testnet, straight from the public indexer. Nothing to sign to look.",
  },
  {
    title: "Tells your story",
    body: "Full-screen slides: your first move, what you did and shipped, your lines of Gno, where you rank among everyone on mainnet, and your persona.",
  },
  {
    title: "Mints your badge",
    body: "Claim an on-chain Day 100 badge from a realm anyone can read. For a newcomer, it's the perfect first transaction.",
  },
];

function card(id: string) {
  const stats = SAMPLES[id];
  const peak = peakHour(stats.hourHistogramUTC);
  return { id, stats, peak, persona: pickPersona(stats, peak) };
}

const PAGE_BG = [
  "radial-gradient(48% 36% at 8% 12%, rgb(30 222 168 / 0.28), transparent 72%)",
  "radial-gradient(46% 34% at 96% 6%, rgb(122 94 255 / 0.32), transparent 72%)",
  "radial-gradient(60% 40% at 50% 70%, rgb(30 222 168 / 0.08), transparent 72%)",
  "radial-gradient(40% 30% at 100% 92%, rgb(122 94 255 / 0.18), transparent 72%)",
].join(",");

export default function Home() {
  const today = gnolandDay(new Date());
  const left = Math.max(0, 100 - today);
  const elapsed = Array.from({ length: Math.min(Math.max(today, 0), 100) }, (_, d) => d);
  const fan = [card("sample-explorer"), card("sample-architect"), card("sample-newcomer")];
  const net = networkSummary();

  return (
    <div className="grain-fixed relative overflow-x-clip" style={{ background: `${PAGE_BG}, #02070a` }}>
      <header className="relative z-10 mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 sm:h-[84px] sm:px-10">
        <Link href="/" aria-label="Day 100 home">
          <Wordmark className="text-[22px] sm:text-[24px]" />
        </Link>
        <nav className="flex items-center gap-6 text-sm text-mist/65">
          <a href="#how" className="transition hover:text-mist">
            How it works
          </a>
          <a href="#personas" className="hidden transition hover:text-mist sm:inline">
            Personas
          </a>
        </nav>
      </header>

      <main>
        {/* Hero: the whole pitch fits the first screen, the glass 100 beside it. */}
        <section className="relative">
          <div className="mx-auto grid max-w-7xl items-center gap-2 px-6 pb-20 sm:px-10 lg:min-h-[calc(100svh-84px)] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-6 lg:pb-12">
            <div className="relative order-2 lg:order-1">
              <p className="inline-flex items-center gap-2.5 font-mono text-xs tracking-[0.16em] text-mint-pale uppercase">
                <span className="live-dot" aria-hidden />
                {today < 100 ? `Day ${Math.max(today, 0)} of 100 · ${left} ${left === 1 ? "day" : "days"} to go` : "Day 100 is here"}
              </p>
              <h1 className="mt-5 font-display text-[clamp(42px,5.5vw,86px)] leading-[0.95] font-light tracking-[-0.05em]">
                Your first <span className="grad-word font-semibold">100 days</span> on gno.land.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist/70">
                Paste any address or @username. In about a minute you get the story of your first 100 days, a card to share,
                and an on-chain badge to claim.
              </p>
              <div className="mt-8 w-full max-w-xl">
                <AddressForm />
              </div>
              <p className="mt-6 font-mono text-[11px] tracking-[0.14em] text-mist/40 uppercase">
                Public chain data only · Nothing stored · Free
              </p>
            </div>

            <div className="relative order-1 h-[min(36vh,320px)] lg:order-2 lg:h-[min(76svh,600px)]">
              <GlassHundred variant="hero" />
              <dl
                aria-label={`gno.land mainnet so far, as of Day ${net.day}`}
                className="glass absolute inset-x-0 bottom-0 mx-auto hidden max-w-[460px] grid-cols-3 gap-2 rounded-[26px] px-5 py-4 lg:grid"
              >
                {[
                  { value: fmt(net.addresses), label: "addresses" },
                  { value: compact(net.txs), label: "transactions" },
                  { value: fmt(net.packages), label: "packages" },
                ].map((f) => (
                  <div key={f.label} className="text-center">
                    <dt className="sr-only">{f.label}</dt>
                    <dd className="font-display text-[26px] leading-none font-normal tracking-[-0.03em]">{f.value}</dd>
                    <dd aria-hidden className="mt-1.5 font-mono text-[10px] tracking-[0.14em] text-mist/50 uppercase">
                      {f.label}
                    </dd>
                  </div>
                ))}
                <p className="col-span-3 mt-2 text-center font-mono text-[10px] tracking-[0.14em] text-mint-pale/70 uppercase">
                  gno.land mainnet · Day 0 to Day {net.day}
                </p>
              </dl>
            </div>
          </div>
        </section>

        {/* Sample cards */}
        <section className="mx-auto max-w-7xl px-6 pb-28 sm:px-10">
          <div className="text-center">
            <p className="font-mono text-xs tracking-[0.16em] text-mint-pale uppercase">Your card</p>
            <h2 className="mt-4 font-display text-[clamp(36px,4.6vw,64px)] leading-[0.95] font-light tracking-[-0.045em]">
              One glass pass. <span className="grad-word font-semibold">Yours to share.</span>
            </h2>
          </div>
          <div className="relative mx-auto mt-16 h-[440px] max-w-[980px] [perspective:1600px] sm:h-[560px]" aria-label="Sample Day 100 cards">
            {fan.map(({ id, stats, peak, persona }, i) => (
              <div
                key={id}
                className="absolute top-1/2 left-1/2 w-[250px] sm:w-[360px]"
                style={{
                  transform: `translate(-50%, -50%) translateX(calc(min(30vw, 300px) * ${i - 1})) rotateY(${(1 - i) * 18}deg) translateZ(${i === 1 ? 60 : 0}px)`,
                  zIndex: i === 1 ? 3 : 1,
                }}
              >
                <Link
                  href={`/u/${id}`}
                  aria-label={`Open the ${stats.label?.toLowerCase()} sample`}
                  className="block overflow-hidden rounded-[28px] shadow-[0_50px_100px_-40px_rgb(0_0_0/0.9),0_0_0_1px_rgb(255_255_255/0.08)] transition duration-500 ease-out hover:-translate-y-3"
                >
                  <Poster stats={stats} persona={persona} peak={peak} today={today} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Chain age */}
        <section className="mx-auto max-w-7xl px-6 pb-28 sm:px-10">
          <div className="glass grid items-center gap-14 rounded-[40px] px-7 py-14 sm:px-14 lg:grid-cols-2">
            <div>
              <p className="font-mono text-xs tracking-[0.16em] text-mint-pale uppercase">Every key is a day</p>
              <h2 className="mt-5 font-display text-[clamp(40px,5.6vw,76px)] leading-[0.92] font-light tracking-[-0.05em]">
                gno.land is <span className="grad-word font-semibold">{Math.min(Math.max(today, 0), 100)} days</span> old.
              </h2>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-mist/65">
                Mainnet went live on Sep 12, 2026.{" "}
                {left > 0 ? `${left} ${left === 1 ? "day" : "days"} to go until Day 100.` : "Day 100 is here."} Day 100 turns
                those first 100 days into a story for everyone who was there, and a starting line for everyone who
                wasn&apos;t.
              </p>
            </div>
            <div className="mx-auto w-full max-w-[440px]">
              <ActivityGrid activeDays={elapsed} today={today} gap="7px" delay={0.2} />
              <div className="mt-4 flex justify-between font-mono text-[11px] tracking-[0.14em] text-mist/45 uppercase">
                <span>Sep 12 · Day 0</span>
                <span>Dec 20 · Day 99</span>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-7xl scroll-mt-10 px-6 pb-28 sm:px-10">
          <h2 className="font-display text-[clamp(36px,4.6vw,60px)] leading-[0.95] font-light tracking-[-0.045em]">How it works</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="glass rounded-[30px] p-8">
                <span
                  className="grid size-12 place-items-center rounded-2xl font-mono text-sm font-semibold text-[#03261c]"
                  style={{
                    background: "radial-gradient(120% 120% at 30% 18%, #e6fff7 0%, #6cf0c8 45%, #0f9a74 100%)",
                    boxShadow: "inset 0 1px 1px rgb(255 255 255 / 0.9), 0 10px 24px -10px rgb(40 220 170 / 0.7)",
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-7 font-display text-3xl font-normal tracking-[-0.03em]">{step.title}</h3>
                <p className="mt-3 leading-relaxed text-mist/65">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Personas */}
        <section id="personas" className="mx-auto max-w-7xl scroll-mt-10 px-6 pb-28 sm:px-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="font-display text-[clamp(36px,4.6vw,60px)] leading-[0.95] font-light tracking-[-0.045em]">
              Seven personas. <span className="grad-word font-semibold">No guessing.</span>
            </h2>
            <p className="max-w-md text-mist/60">
              Your persona comes from fixed rules, checked in this order. The first one that matches is yours, and your card
              tells you why.
            </p>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {RULES.map(({ id, rule }) => {
              const p = PERSONAS[id];
              return (
                <li key={id} className="glass flex flex-col gap-5 rounded-[26px] p-5 sm:p-7">
                  <span style={{ color: p.color, filter: `drop-shadow(0 0 10px ${p.color}66)` }}>
                    <PixelSvg rows={GLYPHS[id]} gap={0.14} className="size-11" />
                  </span>
                  <div>
                    <h3 className="font-display text-2xl font-normal tracking-[-0.03em]">{p.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-mist/60">{rule}</p>
                  </div>
                </li>
              );
            })}
            <li
              className="flex flex-col justify-between gap-5 rounded-[26px] p-5 text-[#03261c] sm:p-7"
              style={{
                background: "radial-gradient(120% 140% at 30% 0%, #e6fff7 0%, #8af7d6 38%, #36dcaa 100%)",
                boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.95), 0 24px 50px -20px rgb(60 230 180 / 0.6)",
              }}
            >
              <p className="font-mono text-xs tracking-[0.14em] uppercase">Which one are you?</p>
              <Link href="/u/sample-architect" className="font-display text-2xl font-semibold tracking-[-0.03em]">
                See a sample story →
              </Link>
            </li>
          </ul>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-10 text-sm text-mist/45 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <Wordmark className="text-xl text-mist/80" />
          <p className="max-w-2xl">
            An independent project made for the Gnome Tavern hackathon. Not affiliated with gno.land or NewTendermint. Data
            comes from gno.land&apos;s public tx-indexer.
          </p>
        </div>
      </footer>
    </div>
  );
}
