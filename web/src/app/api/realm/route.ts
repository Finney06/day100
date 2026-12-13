// GET /api/realm -> { status: "live" | "inert" | "absent" | "unknown" }
// Whether the Day 100 realm is switched on yet. Both gno.land networks hold a new package
// until one of their package approvers enables it, so the claim button asks here first
// instead of opening an Adena request that the chain would refuse.
import { packageStatus } from "@/lib/chain/indexer";
import { REALM } from "@/lib/claim";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await packageStatus(REALM.network, REALM.path, 10_000)
    .then((s) => s.status)
    .catch(() => "unknown" as const);
  return Response.json(
    { status },
    { headers: { "cache-control": status === "unknown" ? "no-store" : "public, max-age=30, s-maxage=60" } },
  );
}
