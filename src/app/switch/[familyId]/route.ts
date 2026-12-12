import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getMemberships, setActiveFamilyCookie } from "@/lib/family";

// Pages people may be sent to after switching (e.g. from a notification).
const PLACES = ["/home", "/chat", "/games", "/memories", "/family"];

/** True when the browser is only fetching ahead of time, not actually opening the page. */
function isPrefetch(req: NextRequest) {
  const h = req.headers;
  return (
    h.has("next-router-prefetch") ||
    h.get("purpose") === "prefetch" ||
    (h.get("sec-purpose") ?? "").includes("prefetch")
  );
}

/**
 * Switch which family you're looking at, then open a page in it. Used by
 * notification taps and invite links. Background prefetches never switch.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const to = req.nextUrl.searchParams.get("to") ?? "/home";
  const dest = PLACES.includes(to) ? to : "/home";
  if (isPrefetch(req)) redirect(dest);
  const memberships = await getMemberships();
  if (memberships.some((m) => m.family_id === familyId)) {
    await setActiveFamilyCookie(familyId);
  }
  redirect(dest);
}
