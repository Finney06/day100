import Link from "next/link";
import { GlassHundred } from "@/components/glass/GlassHundred";
import { AddressForm } from "@/components/landing/AddressForm";
import { HoloDeck } from "@/components/landing/HoloDeck";
import { OffscreenPause } from "@/components/OffscreenPause";
import { DisplayMenu } from "@/components/DisplayMenu";
import { NetworkCity } from "@/components/landing/NetworkCity";
import { Steps } from "@/components/landing/Steps";
import { Tilt } from "@/components/landing/Tilt";
import { PixelSvg } from "@/components/PixelSvg";
import { Wordmark } from "@/components/Wordmark";
import { realmPage } from "@/lib/claim";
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
  const fan = [card("sample-explorer"), card("sample-architect"), card("sample-newcomer")];
  const net = networkSummary();

  return (
    <div className="relative isolate overflow-x-clip" style={{ background: `var(--grain-layer), ${PAGE_BG}, #02070a` }}>
      <div aria-hidden className="grain-live" />
      <header data-offscreen-pause className="relative z-10 mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 sm:h-[84px] sm:px-10">
        <Link href="/" aria-label="Day 100 home" className="whitespace-nowrap">
          <Wordmark className="text-[22px] sm:text-[24px]" />
        </Link>
        <nav className="flex items-center gap-4 text-sm whitespace-nowrap text-mist/65 sm:gap-6">
          <a href="#how" className="hidden transition hover:text-mist sm:inline">
            How it works
          </a>
          <a href="#personas" className="hidden transition hover:text-mist sm:inline">
            Personas
          </a>
          <a href={realmPage()} target="_blank" rel="noreferrer" className="transition hover:text-mist">
            Badge wall<span aria-hidden> ↗</span>
          </a>
          <DisplayMenu />
        </nav>
      </header>

      <main>
        {/* Hero: the whole pitch fits the first screen, the glass 100 beside it. */}
        <section data-offscreen-pause className="relative">
          <div className="mx-auto grid max-w-7xl items-center gap-2 px-6 pb-20 sm:px-10 lg:min-h-[calc(100svh-84px)] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-6 lg:pb-12">
            <div className="relative order-2 lg:order-1">
              {/* The countdown as a progress line, not another pill: the address box is the one pill up here. */}
              <div className="flex items-center gap-3 sm:gap-4">
                <span aria-hidden className="relative h-[3px] w-10 shrink-0 rounded-full bg-white/10 sm:w-32">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${Math.min(Math.max(today, 0), 100)}%`,
                      background: "linear-gradient(90deg, #0f9a74 0%, #5ef2c2 70%, #c9fff0 100%)",
                      boxShadow: "0 0 10px rgb(94 242 194 / 0.55)",
                    }}
                  />
                </span>
                <p className="text-[13.5px] leading-snug text-mist/60 sm:text-[15px]">
                  {today < 100 ? (
                    <>
                      <span className="font-display font-medium text-mist">
                        {left} {left === 1 ? "day" : "days"}
                      </span>{" "}
                      until gno.land turns 100, on Dec 21
                    </>
                  ) : (
                    <span className="font-display font-medium text-mist">gno.land is 100 days old</span>
                  )}
                </p>
              </div>
              <h1 className="mt-5 font-display text-[clamp(42px,5.5vw,86px)] leading-[0.95] font-light tracking-[-0.05em]">
                Your first <span className="grad-word font-semibold">100 days</span> on gno.land.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist/70">
                Paste any wallet address or @username and watch its first 100 days on gno.land play as a short story. Then
                share your card and claim a numbered Day 100 badge, saved on gno.land for good.
              </p>
              <div className="mt-8 w-full max-w-xl">
                <AddressForm />
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-mist/50">
                {["Public chain data only", "Nothing stored", "Free"].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 text-mint/80">
                      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {t}
                  </li>
                ))}
              </ul>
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
                    <dd aria-hidden className="mt-1.5 text-[12.5px] text-mist/55">
                      {f.label}
                    </dd>
                  </div>
                ))}
                <p className="col-span-3 mt-2 border-t border-white/10 pt-2.5 text-center text-[12.5px] text-mist/55">
                  On gno.land mainnet, from launch to <span className="kicker text-[13px]">Day {net.day}</span>
                </p>
              </dl>
            </div>
          </div>
        </section>

        {/* Sample cards */}
        <section data-offscreen-pause className="mx-auto max-w-7xl px-6 pb-28 sm:px-10">
          <div className="text-center">
            <p className="kicker">Your card</p>
            <h2 className="mt-4 font-display text-[clamp(36px,4.6vw,64px)] leading-[0.95] font-light tracking-[-0.045em]">
              One glass pass. <span className="grad-word font-semibold">Yours to share.</span>
            </h2>
          </div>
          <HoloDeck cards={fan} today={today} />
        </section>

        {/* Chain age */}
        <section data-offscreen-pause className="mx-auto max-w-7xl px-6 pb-28 sm:px-10">
          <div className="glass grid items-center gap-14 rounded-[40px] px-7 py-14 sm:px-14 lg:grid-cols-2">
            <div>
              <p className="kicker">Every tower is a day</p>
              <h2 className="mt-5 font-display text-[clamp(40px,5.6vw,76px)] leading-[0.92] font-light tracking-[-0.05em]">
                gno.land is <span className="grad-word font-semibold">{Math.min(Math.max(today, 0), 100)} days</span> old.
              </h2>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-mist/65">
                Mainnet went live on Sep 12, 2026.{" "}
                {left > 0 ? `${left} ${left === 1 ? "day" : "days"} to go until Day 100.` : "Day 100 is here."} Each tower is
                one of its days, as tall as the transactions it carried. Day 100 turns those days into a story for everyone
                who was there, and a starting line for everyone who wasn&apos;t.
              </p>
            </div>
            <NetworkCity days={net.days} today={Math.min(Math.max(today, 0), 99)} />
          </div>
        </section>

        {/* How it works */}
        <section data-offscreen-pause id="how" className="mx-auto max-w-7xl scroll-mt-10 px-6 pb-28 sm:px-10">
          <h2 className="font-display text-[clamp(36px,4.6vw,60px)] leading-[0.95] font-light tracking-[-0.045em]">How it works</h2>
          <Steps />
          <div className="glass mt-5 flex flex-col gap-5 rounded-[30px] p-7 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <p className="kicker">Built on gno.land</p>
              <p className="mt-3 leading-relaxed text-mist/70">
                The badge lives in three open-source Gno packages, tested with 34 tests:{" "}
                <span className="text-mist">milestone</span>, a reusable badge list any app can use;{" "}
                <span className="text-mist">day100</span>, which gives out the badges and keeps the public wall and the top
                apps board; and <span className="text-mist">tavern</span>, a guestbook only badge holders can sign.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a href={realmPage()} target="_blank" rel="noreferrer" className="btn-ghost rounded-full px-5 py-2.5 text-sm">
                See it on gno.land ↗
              </a>
              <a href="https://github.com/Finney06/day100" target="_blank" rel="noreferrer" className="btn-ghost rounded-full px-5 py-2.5 text-sm">
                Read the code ↗
              </a>
            </div>
          </div>
        </section>

        {/* Personas */}
        <section data-offscreen-pause id="personas" className="mx-auto max-w-7xl scroll-mt-10 px-6 pb-28 sm:px-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="font-display text-[clamp(36px,4.6vw,60px)] leading-[0.95] font-light tracking-[-0.045em]">
              Seven personas. <span className="grad-word font-semibold">No guessing.</span>
            </h2>
            <p className="max-w-md text-mist/60">
              Your persona comes from fixed rules, checked in this order. The first one that matches is yours, and your card
              tells you why.
            </p>
          </div>
          <ul className="mt-12 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
            {RULES.map(({ id, rule }, i) => {
              const p = PERSONAS[id];
              return (
                <li key={id}>
                  <Tilt className="h-full" rounded="rounded-[26px]" max={8}>
                    <div className="glass group flex h-full flex-col gap-5 rounded-[26px] p-5 sm:p-7">
                      <div className="flex items-start justify-between">
                        <span
                          className="grid size-14 place-items-center rounded-[18px] text-white transition duration-500 group-hover:-translate-y-1 group-hover:rotate-[-4deg] sm:size-16"
                          style={{
                            background: `radial-gradient(120% 120% at 30% 16%, #ffffffd9 0%, ${p.color} 44%, color-mix(in srgb, ${p.color} 42%, #02070a) 100%)`,
                            boxShadow: `inset 0 1px 1px rgb(255 255 255 / 0.95), inset 0 -4px 10px rgb(0 0 0 / 0.28), 0 14px 30px -12px ${p.color}`,
                          }}
                        >
                          <PixelSvg rows={GLYPHS[id]} gap={0.14} className="size-8 drop-shadow-[0_1px_2px_rgb(0_0_0/0.45)] sm:size-9" />
                        </span>
                        <span className="font-display text-[15px] font-medium text-mist/35" aria-label={`Rule ${i + 1}`}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-normal tracking-[-0.03em]">{p.name}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-mist/60">{rule}</p>
                      </div>
                    </div>
                  </Tilt>
                </li>
              );
            })}
            <li>
              <Tilt className="h-full" rounded="rounded-[26px]" max={8}>
                <Link
                  href="/u/sample-architect"
                  className="group relative flex h-full flex-col justify-between gap-5 overflow-hidden rounded-[26px] p-5 text-[#03261c] sm:p-7"
                  style={{
                    background: "radial-gradient(120% 140% at 30% 0%, #e6fff7 0%, #8af7d6 38%, #36dcaa 100%)",
                    boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.95), 0 24px 50px -20px rgb(60 230 180 / 0.6)",
                  }}
                >
                  <span aria-hidden className="sheen-sweep absolute inset-y-0 left-0 w-1/2 opacity-70" />
                  <p className="relative font-display text-[15px] font-medium">Which one are you?</p>
                  <p className="relative font-display text-2xl font-semibold tracking-[-0.03em]">
                    See a sample story{" "}
                    <span aria-hidden className="inline-block transition duration-300 group-hover:translate-x-1.5">
                      →
                    </span>
                  </p>
                </Link>
              </Tilt>
            </li>
          </ul>
        </section>
      </main>

      <OffscreenPause />
      <footer data-offscreen-pause className="border-t border-white/10">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-12 text-sm text-mist/45 sm:px-10 md:grid-cols-[1fr_auto] md:items-start">
          <div>
            <Wordmark className="text-xl text-mist/80" />
            <p className="mt-4 max-w-xl leading-relaxed">
              An independent project made for the Gnome Tavern hackathon. Not affiliated with gno.land or NewTendermint.
              Data comes from gno.land&apos;s public tx-indexer.
            </p>
          </div>
          <nav aria-label="More about Day 100" className="flex flex-wrap gap-x-7 gap-y-3 text-sm md:justify-end">
            <a href="#how" className="transition hover:text-mist">
              How it works
            </a>
            <a href="#personas" className="transition hover:text-mist">
              Personas
            </a>
            <a href={realmPage()} target="_blank" rel="noreferrer" className="transition hover:text-mist">
              The realm ↗
            </a>
            <a href="https://github.com/Finney06/day100" target="_blank" rel="noreferrer" className="transition hover:text-mist">
              Code ↗
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
