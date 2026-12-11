import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "./supabase/server";
import { getUser } from "./family";

export const REPORT_TZ = "America/Chicago";

export const RANGES = [
  { key: "7d", label: "Last 7 days", days: 7, grain: "day" },
  { key: "30d", label: "Last 30 days", days: 30, grain: "day" },
  { key: "90d", label: "Last 90 days", days: 90, grain: "week" },
  { key: "12m", label: "Last 12 months", days: 365, grain: "month" },
  { key: "all", label: "All time", days: 0, grain: "month" },
] as const;

export const GRAINS = [
  { key: "day", label: "Daily" },
  { key: "week", label: "Weekly" },
  { key: "month", label: "Monthly" },
  { key: "year", label: "Yearly" },
] as const;

export const DIMENSIONS = [
  { key: "family_role", label: "Family role" },
  { key: "age_range", label: "Age" },
  { key: "gender", label: "Gender" },
  { key: "referral_source", label: "How they heard" },
  { key: "region", label: "State" },
  { key: "device", label: "Device" },
] as const;

export type Grain = (typeof GRAINS)[number]["key"];
export type Dimension = (typeof DIMENSIONS)[number]["key"];

export type ReportParams = {
  from: Date;
  to: Date;
  rangeKey: string;
  rangeLabel: string;
  grain: Grain;
  dim: Dimension;
  query: string; // to keep the same filters on links
};

/** "2026-12-01" at midnight Central time → a Date. */
function centralMidnight(ymd: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const guess = new Date(`${ymd}T12:00:00Z`);
  const offset =
    new Intl.DateTimeFormat("en-US", { timeZone: REPORT_TZ, timeZoneName: "longOffset" })
      .formatToParts(guess)
      .find((p) => p.type === "timeZoneName")
      ?.value.replace("GMT", "") || "-06:00";
  const d = new Date(`${ymd}T00:00:00${offset}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseReportParams(sp: Record<string, string | string[] | undefined>): ReportParams {
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const now = new Date();
  let from: Date;
  let to = new Date(now.getTime() + 60_000);
  let rangeKey = get("range") || "30d";
  let rangeLabel: string;
  let defaultGrain: Grain = "day";

  const customFrom = centralMidnight(get("from"));
  const customTo = centralMidnight(get("to"));
  if (rangeKey === "custom" && customFrom && customTo && customTo >= customFrom) {
    from = customFrom;
    to = new Date(customTo.getTime() + 24 * 3600 * 1000);
    rangeLabel = `${get("from")} to ${get("to")}`;
    const days = (to.getTime() - from.getTime()) / 86_400_000;
    defaultGrain = days > 180 ? "month" : days > 45 ? "week" : "day";
  } else {
    const r = RANGES.find((x) => x.key === rangeKey) ?? RANGES[1];
    rangeKey = r.key;
    rangeLabel = r.label;
    from = r.days ? new Date(now.getTime() - r.days * 86_400_000) : new Date("2026-01-01T00:00:00Z");
    defaultGrain = r.grain;
  }

  const grain = (GRAINS.find((g) => g.key === get("grain"))?.key ?? defaultGrain) as Grain;
  const dim = (DIMENSIONS.find((d) => d.key === get("dim"))?.key ?? "family_role") as Dimension;
  const q = new URLSearchParams({ range: rangeKey });
  if (rangeKey === "custom") {
    q.set("from", get("from"));
    q.set("to", get("to"));
  }
  q.set("grain", grain);
  q.set("dim", dim);
  return { from, to, rangeKey, rangeLabel, grain, dim, query: q.toString() };
}

/** Only people listed in app_admins can see admin pages; others get "not found". */
export const requireAppAdmin = cache(async () => {
  const user = await getUser();
  if (!user) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_app_admin");
  if (data !== true) notFound();
  return user;
});

export const isAppAdmin = cache(async () => {
  if (!(await getUser())) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_app_admin");
  return data === true;
});

export type Overview = Record<string, number | null> & { plans: Record<string, number> };
export type SignupPoint = { period: string; signups: number; cumulative: number };
export type BreakdownRow = {
  grp: string;
  users: number;
  new_users: number;
  active_users: number;
  sessions: number;
  avg_session_minutes: number | null;
  minutes_per_active_user: number | null;
  posts: number;
  photos: number;
  videos: number;
  comments: number;
  hearts: number;
  messages: number;
  invites: number;
  upgrades: number;
  locked_taps: number;
};
export type TimeCell = { dow: number; hour: number; events: number };
export type FeatureRow = { feature: string; total: number; people: number };
export type SourceRow = { source: string; campaign: string; visits: number; signups: number; in_family: number; came_back: number };
export type RetentionRow = { cohort: string; size: number; weeks_elapsed: number; w1: number; w2: number; w3: number; w4: number };

export async function loadReports(p: ReportParams) {
  await requireAppAdmin();
  const supabase = await createClient();
  const range = { p_from: p.from.toISOString(), p_to: p.to.toISOString() };
  const [overview, signups, breakdown, time, features, retention, unlimited, sources, kinds] = await Promise.all([
    supabase.rpc("admin_overview", range),
    supabase.rpc("admin_signups", { ...range, p_grain: p.grain }),
    supabase.rpc("admin_breakdown", { ...range, p_dim: p.dim }),
    supabase.rpc("admin_time_of_day", range),
    supabase.rpc("admin_feature_totals", range),
    supabase.rpc("admin_retention", { p_weeks: 8 }),
    supabase.rpc("admin_unlimited_summary", range),
    supabase.rpc("admin_signup_sources", range),
    supabase.rpc("admin_space_kinds", range),
  ]);
  const error = [overview, signups, breakdown, time, features, retention].find((r) => r.error)?.error;
  return {
    error: error?.message,
    overview: (overview.data ?? { plans: {} }) as Overview,
    signups: (signups.data ?? []) as SignupPoint[],
    breakdown: (breakdown.data ?? []) as BreakdownRow[],
    time: (time.data ?? []) as TimeCell[],
    features: (features.data ?? []) as FeatureRow[],
    retention: (retention.data ?? []) as RetentionRow[],
    unlimited: (unlimited.data ?? {}) as Record<string, number>,
    sources: (sources.data ?? []) as SourceRow[],
    sourcesError: sources.error?.message,
    kinds: (kinds.data ?? null) as { families: number; groups: number; new_families: number; new_groups: number } | null,
  };
}

export async function loadBreakdown(p: ReportParams, dim: Dimension) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_breakdown", {
    p_from: p.from.toISOString(),
    p_to: p.to.toISOString(),
    p_dim: dim,
  });
  return (data ?? []) as BreakdownRow[];
}

export const FEATURE_LABELS: Record<string, string> = {
  family_created: "Families created",
  family_joined: "Joined a family",
  kid_profile_added: "Kid profiles added",
  post_created: "Posts",
  photo_shared: "Photos shared",
  video_shared: "Videos shared",
  comment_added: "Comments",
  heart_added: "Hearts",
  message_sent: "Chat messages",
  invite_sent: "Invites sent",
  plan_changed: "Plan changes",
  locked_feature_tapped: "Taps on paid features",
  upgrade_viewed: "Viewed upgrade options",
  unlimited_requested: "Asked for Unlimited",
  challenge_entry: "Photo challenge entries",
  challenge_vote: "Photo challenge votes",
  sticker_reaction: "Sticker reactions",
};
