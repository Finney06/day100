"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MY_ADDRESS_KEY } from "@/lib/me";
import { isAddress, isUsername } from "@/lib/gnoland";

/** The parts of Adena's injected API that we use. */
interface Adena {
  AddEstablish(name: string): Promise<unknown>;
  GetAccount(): Promise<{ status?: string; data?: { address?: string } }>;
}

export function AddressForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  function open(who: string) {
    router.push(`/u/${encodeURIComponent(who.trim().toLowerCase().replace(/^@/, ""))}`);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isAddress(value) && !isUsername(value)) {
      setError("That doesn't look like a gno.land address or username. Addresses start with g1 and are 40 characters long.");
      return;
    }
    open(value);
  }

  async function connect() {
    const adena = (window as unknown as { adena?: Adena }).adena;
    if (!adena) {
      window.open("https://adena.app", "_blank", "noopener,noreferrer");
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      await adena.AddEstablish("Day 100");
      const account = await adena.GetAccount();
      const address = account?.data?.address;
      if (address && isAddress(address)) {
        try {
          sessionStorage.setItem(MY_ADDRESS_KEY, address.toLowerCase());
        } catch {
          // Private mode: the card just says the address instead of "your wallet".
        }
        open(address);
      }
      else setError("Adena didn't share an address. Unlock your wallet and try again.");
    } catch {
      setError("Couldn't connect to Adena. Unlock your wallet and try again.");
    } finally {
      setConnecting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-xl" noValidate>
      <label htmlFor="address" className="sr-only">
        Your gno.land address or username
      </label>
      <div className="glass flex flex-col gap-2 rounded-[30px] p-2 sm:flex-row sm:rounded-full">
        <input
          id="address"
          name="address"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder="g1… address or @username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "address-error" : undefined}
          className="box-border h-14 min-h-14 w-full min-w-0 flex-1 rounded-full border border-white/12 bg-white/[0.05] px-5 font-mono text-[15px] text-mist transition outline-none placeholder:text-mist/45 focus:border-mint/50 focus:bg-white/[0.07] sm:w-auto sm:border-transparent sm:bg-transparent sm:focus:border-transparent sm:focus:bg-white/[0.05]"
        />
        <button
          type="submit"
          className="h-14 w-full shrink-0 rounded-full px-7 sm:w-auto font-semibold text-[#03261c] transition hover:brightness-105 active:scale-[0.98]"
          style={{
            background: "radial-gradient(120% 140% at 30% 0%, #e6fff7 0%, #8af7d6 38%, #36dcaa 100%)",
            boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.95), inset 0 -3px 8px rgb(0 100 72 / 0.35), 0 16px 36px -12px rgb(60 230 180 / 0.6)",
          }}
        >
          See my 100 days
        </button>
      </div>
      {error ? (
        <p id="address-error" role="alert" className="mt-3 pl-2 text-sm text-coral">
          {error}
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3 pl-2 text-sm text-mist/55">
        <button
          type="button"
          onClick={connect}
          disabled={connecting}
          className="group inline-flex items-center gap-2 font-medium text-mist transition hover:text-mint disabled:opacity-60"
        >
          <svg aria-hidden viewBox="0 0 20 20" className="size-[18px] text-mint/90">
            <path
              d="M3.5 6.5A2 2 0 0 1 5.5 4.5h8.5v2M3.5 6.5v8a2 2 0 0 0 2 2h10a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-10a2 2 0 0 1-2-1Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="13.25" cy="11.5" r="1.1" fill="currentColor" />
          </svg>
          {connecting ? "Connecting…" : "Use my Adena wallet"}
          <span aria-hidden className="transition duration-300 group-hover:translate-x-1">
            →
          </span>
        </button>
        <span>
          Or try a sample:{" "}
          <Link href="/u/sample-architect" className="text-mist/80 underline decoration-mist/25 underline-offset-4 transition hover:text-mint">
            builder
          </Link>
          ,{" "}
          <Link href="/u/sample-explorer" className="text-mist/80 underline decoration-mist/25 underline-offset-4 transition hover:text-mint">
            explorer
          </Link>
          ,{" "}
          <Link href="/u/sample-newcomer" className="text-mist/80 underline decoration-mist/25 underline-offset-4 transition hover:text-mint">
            newcomer
          </Link>
        </span>
      </div>
    </form>
  );
}
