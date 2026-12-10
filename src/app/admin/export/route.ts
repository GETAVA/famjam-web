import type { NextRequest } from "next/server";
import { labelFor } from "@/lib/demographics";
import { sourceLabel } from "@/lib/attribution";
import { DIMENSIONS, FEATURE_LABELS, loadBreakdown, loadReports, parseReportParams } from "@/lib/admin";

type Row = (string | number | null | undefined)[];

function csv(rows: Row[]): string {
  return rows
    .map((r) =>
      r
        .map((v) => {
          const s = v == null ? "" : String(v);
          // Quote, and neutralise spreadsheet formulas.
          const safe = /^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s;
          return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
        })
        .join(","),
    )
    .join("\n");
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Downloads a report as a CSV file (opens in Excel / Google Sheets). Admins only. */
export async function GET(request: NextRequest) {
  const sp = Object.fromEntries(request.nextUrl.searchParams.entries());
  const params = parseReportParams(sp);
  const report = sp.report ?? "all";
  const r = await loadReports(params); // also checks admin access

  const sections: Record<string, () => Promise<Row[]>> = {
    overview: async () => [
      ["Metric", "Value"],
      ...Object.entries(r.overview)
        .filter(([k]) => k !== "plans")
        .map(([k, v]) => [k, v as number]),
      ...Object.entries(r.overview.plans ?? {}).map(([plan, count]) => [`families_on_${plan}`, count]),
      ...Object.entries(r.unlimited ?? {}).map(([k, v]) => [k, v]),
    ],
    signups: async () => [["Period start", "New sign-ups", "Running total"], ...r.signups.map((s) => [s.period, s.signups, s.cumulative])],
    demographics: async () => {
      const rows: Row[] = [["Dimension", "Group", "People", "New in period"]];
      for (const d of DIMENSIONS.filter((x) => x.key !== "device")) {
        for (const g of await loadBreakdown(params, d.key)) rows.push([d.label, labelFor(d.key, g.grp), g.users, g.new_users]);
      }
      return rows;
    },
    usage: async () => {
      const dimLabel = DIMENSIONS.find((d) => d.key === params.dim)?.label ?? params.dim;
      return [
        [dimLabel, "People", "Active", "Visits", "Avg visit (min)", "Minutes per active person", "Posts", "Photos", "Videos", "Comments", "Hearts", "Chat messages", "Invites", "Upgrades", "Paid-feature taps"],
        ...r.breakdown.map((g) => [
          labelFor(params.dim, g.grp), g.users, g.active_users, g.sessions, g.avg_session_minutes, g.minutes_per_active_user,
          g.posts, g.photos, g.videos, g.comments, g.hearts, g.messages, g.invites, g.upgrades, g.locked_taps,
        ]),
      ];
    },
    time: async () => [["Day", "Hour (local)", "Actions"], ...r.time.map((c) => [DAYS[c.dow], c.hour, c.events])],
    features: async () => [["Feature", "Times", "People"], ...r.features.map((f) => [FEATURE_LABELS[f.feature] ?? f.feature, f.total, f.people])],
    sources: async () => [
      ["Source", "Tag", "Link visits", "Sign-ups", "In a family", "Came back"],
      ...r.sources.map((x) => [sourceLabel(x.source), x.campaign, x.visits, x.signups, x.in_family, x.came_back]),
    ],
    retention: async () => [
      ["Signed up (week of)", "People", "Week 1 %", "Week 2 %", "Week 3 %", "Week 4 %"],
      ...r.retention.map((c) => [c.cohort, c.size, ...[c.w1, c.w2, c.w3, c.w4].map((v, i) => (c.weeks_elapsed > i ? v : ""))]),
    ],
  };

  let body: string;
  if (report === "all") {
    const parts: string[] = [csv([["FamJam metrics", params.rangeLabel], ["From", params.from.toISOString()], ["To", params.to.toISOString()]])];
    for (const [name, build] of Object.entries(sections)) {
      parts.push(csv([[name.toUpperCase()]]) + "\n" + csv(await build()));
    }
    body = parts.join("\n\n");
  } else {
    const build = sections[report];
    if (!build) return new Response("Unknown report", { status: 400 });
    body = csv(await build());
  }

  const day = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="famjam-${report}-${params.rangeKey}-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
