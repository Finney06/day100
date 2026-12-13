import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";

export default function NotFound() {
  return (
    <main className="grain-fixed grid min-h-dvh place-items-center px-6">
      <div className="max-w-lg text-center">
        <Wordmark className="text-2xl text-mist/70" />
        <h1 className="mt-10 font-display text-[clamp(44px,7vw,80px)] leading-[0.9] font-extrabold tracking-[-0.045em] wdth-80">
          That&apos;s not a gno.land address.
        </h1>
        <p className="mt-6 text-lg text-mist/65">
          A gno.land address starts with <span className="font-mono text-mist">g1</span> and is 40 characters long.
        </p>
        <Link
          href="/"
          className="mt-10 inline-flex h-14 items-center rounded-full bg-mint px-7 font-semibold text-void transition hover:bg-[#d6ff5c]"
        >
          Try again
        </Link>
      </div>
    </main>
  );
}
