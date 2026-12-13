import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GlassHundred } from "@/components/glass/GlassHundred";
import { Wordmark } from "@/components/Wordmark";

// A local tool: the 1200x630 frame that the site's link preview (src/app/opengraph-image.jpg)
// is shot from, with the real 3D glass "100". With ?bare=1 the words are left out, for the
// backdrop that personal previews write a name on (assets/og/name-backdrop.jpg).
// Only exists on `next dev`, never on the public site.

export const metadata: Metadata = { title: "Link preview frame", robots: { index: false } };

const BG = [
  "radial-gradient(46% 52% at 6% 8%, rgb(30 222 168 / 0.26), transparent 72%)",
  "radial-gradient(40% 60% at 98% 0%, rgb(122 94 255 / 0.34), transparent 72%)",
  "radial-gradient(42% 56% at 74% 100%, rgb(30 222 168 / 0.16), transparent 72%)",
  "radial-gradient(36% 46% at 0% 100%, rgb(122 94 255 / 0.16), transparent 72%)",
].join(",");

export default async function LinkPreviewFrame({ searchParams }: PageProps<"/og-frame">) {
  if (process.env.NODE_ENV !== "development") notFound();
  const bare = (await searchParams).bare === "1";
  return (
    <div id="frame" className="grain-fixed relative h-[630px] w-[1200px] overflow-hidden" style={{ background: `${BG}, #02070a` }}>
      <div className="absolute top-[58px] left-[76px]">
        <Wordmark className="text-[30px]" />
      </div>

      <div className={`absolute top-[172px] left-[76px] w-[650px] ${bare ? "hidden" : ""}`}>
        <p className="font-mono text-[15px] tracking-[0.18em] text-mint-pale uppercase">Sep 12 — Dec 21 · gno.land mainnet</p>
        <h1 className="mt-6 font-display text-[82px] leading-[0.94] font-light tracking-[-0.05em]">
          Your first <span className="grad-word font-semibold">100 days</span> on gno.land.
        </h1>
        <p className="mt-7 text-[25px] leading-[1.35] text-mist/70">
          Your story in slides, a glass card to share,
          <br />
          and an on-chain badge to claim.
        </p>
      </div>

      <p className="absolute bottom-[56px] left-[76px] font-mono text-[16px] tracking-[0.16em] text-mist/50 uppercase">
        first100days.vercel.app
      </p>

      <div className="absolute top-[16px] right-[4px] h-[598px] w-[556px]">
        <GlassHundred variant="hero" />
      </div>
    </div>
  );
}
