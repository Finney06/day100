import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeployPanel } from "./DeployPanel";
import { readPackages } from "./packages";

// A local tool for publishing the Day 100 Gno code from the builder's own Adena wallet.
// It reads ../gno from disk, so it only exists on `next dev`, never on the public site.

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Publish Day 100 to gno.land", robots: { index: false } };

export default async function DeployPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const packages = await readPackages();
  return <DeployPanel packages={packages} />;
}
