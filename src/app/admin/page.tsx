import Link from "next/link";
import { JarLogo } from "@/components/JarLogo";
import { labelFor } from "@/lib/demographics";
import { sourceLabel } from "@/lib/attribution";
import {
  DIMENSIONS,
  FEATURE_LABELS,
  GRAINS,
  RANGES,
  REPORT_TZ,
  loadBreakdown,
  loadReports,
  parseReportParams,
  type BreakdownRow,
} from "@/lib/admin";
import { ColumnChart, GroupBars, fmt, heat } from "./charts";
import { PrintButton } from "./PrintButton";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hourLabel = (h: number) => (h === 0 ? "12a" : h < 12 ? `${h}a` : h === 12 ? "12p" : `${h - 12}p`);

function periodLabel(iso: string, grain: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  if (grain === "year") return String(d.getUTCFullYear());
  if (grain === "month") return d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_1px_6px_rgba(67,20,7,0.06)] break-inside-avoid">
      <p className="text-[13px] font-extrabold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-display text-[30px] font-semibold leading-none tabular-nums">{value}</p>
      {sub && <p className="mt-1.5 text-[13px] leading-snug text-muted">{sub}</p>}
    </div>
  );
}

function Section({ title, note, children, actions }: { title: string; note?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="rounded-[22px] bg-white p-5 shadow-[0_1px_6px_rgba(67,20,7,0.06)] break-inside-avoid print:shadow-none">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-semibold">{title}</h2>
          {note && <p className="mt-0.5 max-w-3xl text-[14px] text-muted">{note}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 print:hidden">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`inline-flex min-h-10 items-center rounded-full px-4 text-[14px] font-extrabold ${
        active ? "bg-ember text-white" : "border-[1.5px] border-line bg-white text-lid"
      }`}
    >
      {children}
    </Link>
  );
}

function CsvLink({ report, query }: { report: string; query: string }) {
  return (
    <a href={`/admin/export?report=${report}&${query}`} className="inline-flex min-h-10 items-center rounded-full border-[1.5px] border-line bg-white px-4 text-[14px] font-extrabold text-lid">
      CSV
    </a>
  );
}

const usageCols: { key: keyof BreakdownRow; label: string; digits?: number }[] = [
  { key: "users", label: "People" },
  { key: "active_users", label: "Active" },
  { key: "sessions", label: "Visits" },
  { key: "avg_session_minutes", label: "Avg visit (min)", digits: 1 },
  { key: "posts", label: "Posts" },
  { key: "photos", label: "Photos" },
  { key: "videos", label: "Videos" },
  { key: "comments", label: "Comments" },
  { key: "hearts", label: "Hearts" },
  { key: "messages", label: "Chat msgs" },
  { key: "invites", label: "Invites" },
  { key: "upgrades", label: "Upgrades" },
];

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = parseReportParams(await searchParams);
  const withParams = (changes: Record<string, string>) => {
    const q = new URLSearchParams(params.query);
    for (const [k, v] of Object.entries(changes)) q.set(k, v);
    if (q.get("range") !== "custom") {
      q.delete("from");
      q.delete("to");
    }
    return `/admin?${q.toString()}`;
  };

  const [r, ...demo] = await Promise.all([
    loadReports(params),
    ...(["family_role", "age_range", "gender", "referral_source", "region"] as const).map((d) => loadBreakdown(params, d)),
  ]);
  const [byRole, byAge, byGender, bySource, byRegion] = demo as BreakdownRow[][];
  const o = r.overview;
  const n = (k: string) => (o[k] as number | null | undefined) ?? 0;
  const stickiness = n("mau") ? Math.round((n("dau") / n("mau")) * 100) : null;

  // Time of day
  const byHour = Array.from({ length: 24 }, (_, h) => r.time.filter((c) => c.hour === h).reduce((s, c) => s + c.events, 0));
  const peakHour = byHour.indexOf(Math.max(...byHour));
  const cellMax = Math.max(0, ...r.time.map((c) => c.events));
  const colMax = (key: keyof BreakdownRow) => Math.max(0, ...r.breakdown.map((row) => Number(row[key] ?? 0)));

  // Sign-up sources: totals per source, and per tagged campaign/video
  const srcTotals = new Map<string, { visits: number; signups: number; in_family: number; came_back: number }>();
  for (const row of r.sources) {
    const cur = srcTotals.get(row.source) ?? { visits: 0, signups: 0, in_family: 0, came_back: 0 };
    cur.visits += row.visits;
    cur.signups += row.signups;
    cur.in_family += row.in_family;
    cur.came_back += row.came_back;
    srcTotals.set(row.source, cur);
  }
  const sourceRows = [...srcTotals.entries()].sort((a, b) => b[1].signups - a[1].signups || b[1].visits - a[1].visits);
  const campaignRows = r.sources.filter((x) => x.campaign);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

  const generated = new Date().toLocaleString("en-US", { timeZone: REPORT_TZ, dateStyle: "medium", timeStyle: "short" });

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 print:max-w-none print:gap-4 print:p-0">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <JarLogo size={44} />
          <div>
            <h1 className="font-display text-[28px] font-semibold leading-tight">FamJam metrics</h1>
            <p className="text-[14px] text-muted">
              {params.rangeLabel} · generated {generated} (Central time)
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <PrintButton />
          <CsvLink report="all" query={params.query} />
          <Link href="/home" className="min-h-11 px-2 font-bold text-muted underline underline-offset-4">
            Back to app
          </Link>
        </div>
      </header>

      <nav aria-label="Date range" className="flex flex-wrap items-center gap-2 print:hidden">
        {RANGES.map((x) => (
          <Chip key={x.key} href={withParams({ range: x.key, grain: x.grain })} active={params.rangeKey === x.key}>
            {x.label}
          </Chip>
        ))}
        <form action="/admin" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="range" value="custom" />
          <input type="hidden" name="dim" value={params.dim} />
          <label className="sr-only" htmlFor="from">From</label>
          <input id="from" name="from" type="date" required className="min-h-10 rounded-xl border-[1.5px] border-line bg-white px-2 text-[14px]" />
          <span className="text-muted">to</span>
          <label className="sr-only" htmlFor="to">To</label>
          <input id="to" name="to" type="date" required className="min-h-10 rounded-xl border-[1.5px] border-line bg-white px-2 text-[14px]" />
          <button type="submit" className="min-h-10 rounded-full bg-lid px-4 text-[14px] font-extrabold text-white">
            Apply
          </button>
        </form>
      </nav>

      {r.error && (
        <p role="alert" className="rounded-2xl bg-peach p-4 font-bold">
          Some numbers couldn&rsquo;t load: {r.error}. Make sure the analytics SQL has been run in Supabase.
        </p>
      )}

      {/* ---------- Headline numbers ---------- */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Total sign-ups" value={fmt(n("total_users"))} sub={`${fmt(n("new_users"))} new in this period`} />
        {r.kinds ? (
          <Tile
            label="Families · groups"
            value={`${fmt(r.kinds.families)} · ${fmt(r.kinds.groups)}`}
            sub={`${fmt(r.kinds.new_families)} new families · ${fmt(r.kinds.new_groups)} new friend groups · avg ${fmt(n("avg_family_size"), 1)} people each`}
          />
        ) : (
          <Tile label="Families" value={fmt(n("total_families"))} sub={`${fmt(n("new_families"))} new · avg ${fmt(n("avg_family_size"), 1)} people each`} />
        )}
        <Tile label="Monthly active" value={fmt(n("mau"))} sub={`Weekly ${fmt(n("wau"))} · Daily ${fmt(n("dau"))}`} />
        <Tile label="Stickiness" value={stickiness == null ? "—" : `${stickiness}%`} sub="Daily ÷ monthly active people" />
        <Tile label="Avg visit" value={`${fmt(n("avg_session_minutes"), 1)} min`} sub={`Median ${fmt(n("median_session_minutes"), 1)} min · ${fmt(n("sessions"))} visits`} />
        <Tile label="Invite → join" value={o.invite_conversion_pct == null ? "—" : `${fmt(n("invite_conversion_pct"))}%`} sub={`${fmt(n("invites_sent"))} invites · ${fmt(n("joins"))} joined`} />
        <Tile label="Activated families" value={o.activation_pct == null ? "—" : `${fmt(n("activation_pct"))}%`} sub="3+ adults and a post within 7 days" />
        <Tile label="Families with a grandparent" value={o.grandparent_family_pct == null ? "—" : `${fmt(n("grandparent_family_pct"))}%`} sub={`Home-screen installs: ${o.home_screen_pct == null ? "—" : `${fmt(n("home_screen_pct"))}%`} of visitors`} />
      </div>

      <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {[
          ["Posts", "posts"],
          ["Photos", "photos"],
          ["Videos", "videos"],
          ["Comments", "comments"],
          ["Hearts", "hearts"],
          ["Chat messages", "messages"],
        ].map(([label, key]) => (
          <Tile key={key} label={label!} value={fmt(n(key!))} />
        ))}
      </div>

      {/* ---------- Sign-ups ---------- */}
      <Section
        title="Sign-ups over time"
        note="New accounts per period. Hover a bar for the exact number."
        actions={
          <>
            {GRAINS.map((g) => (
              <Chip key={g.key} href={withParams({ grain: g.key })} active={params.grain === g.key}>
                {g.label}
              </Chip>
            ))}
            <CsvLink report="signups" query={params.query} />
          </>
        }
      >
        <ColumnChart
          label={`New sign-ups, ${params.grain}ly`}
          points={r.signups.map((s) => ({
            x: periodLabel(s.period, params.grain),
            y: s.signups,
            tip: `${periodLabel(s.period, params.grain)}: ${fmt(s.signups)} new · ${fmt(s.cumulative)} total`,
          }))}
        />
        <details className="mt-3 print:hidden">
          <summary className="cursor-pointer font-bold text-ember">Show as a table</summary>
          <table className="mt-2 w-full max-w-md text-[14px] tabular-nums">
            <thead>
              <tr className="text-left text-muted"><th className="py-1">Period</th><th className="text-right">New</th><th className="text-right">Running total</th></tr>
            </thead>
            <tbody>
              {r.signups.map((s) => (
                <tr key={s.period} className="border-t border-line">
                  <td className="py-1">{periodLabel(s.period, params.grain)}</td>
                  <td className="text-right">{fmt(s.signups)}</td>
                  <td className="text-right">{fmt(s.cumulative)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </Section>

      {/* ---------- Sources ---------- */}
      <Section
        title="Where sign-ups come from"
        note="Tag every link you post: joinfamjam.com/?src=tiktok (or instagram, facebook), and add &c= for the video, e.g. &c=whatis. Visits count each browser once per link. Family invite = joined from someone's invite link."
        actions={<CsvLink report="sources" query={params.query} />}
      >
        {r.sourcesError ? (
          <p className="rounded-2xl bg-peach p-4 font-bold">
            Not set up yet: run supabase/migrations/20261215000000_signup_sources.sql in the Supabase SQL Editor.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-[1fr_1.3fr]">
            <div>
              <h3 className="mb-2 text-[15px] font-extrabold uppercase tracking-wide text-muted">Sign-ups by source</h3>
              <GroupBars rows={sourceRows.map(([k, v]) => ({ label: sourceLabel(k), value: v.signups }))} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-[14px] tabular-nums">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1">Source</th>
                    <th className="text-right">Link visits</th>
                    <th className="text-right">Sign-ups</th>
                    <th className="text-right">Visit → sign-up</th>
                    <th className="text-right">In a family</th>
                    <th className="text-right">Came back</th>
                  </tr>
                </thead>
                <tbody>
                  {sourceRows.length === 0 && (
                    <tr><td colSpan={6} className="py-2 text-muted">No sign-ups or tagged visits in this period.</td></tr>
                  )}
                  {sourceRows.map(([k, v]) => (
                    <tr key={k} className="border-t border-line">
                      <td className="py-1.5 font-bold">{sourceLabel(k)}</td>
                      <td className="text-right">{v.visits ? fmt(v.visits) : "—"}</td>
                      <td className="text-right">{fmt(v.signups)}</td>
                      <td className="text-right">{v.visits ? pct(v.signups, v.visits) : "—"}</td>
                      <td className="text-right">{pct(v.in_family, v.signups)}</td>
                      <td className="text-right">{pct(v.came_back, v.signups)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {campaignRows.length > 0 && (
                <>
                  <h3 className="mb-1 mt-5 text-[15px] font-extrabold uppercase tracking-wide text-muted">By post or video</h3>
                  <table className="w-full min-w-[460px] text-[14px] tabular-nums">
                    <thead>
                      <tr className="text-left text-muted">
                        <th className="py-1">Source</th><th>Tag</th>
                        <th className="text-right">Link visits</th><th className="text-right">Sign-ups</th><th className="text-right">Visit → sign-up</th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaignRows.map((x) => (
                        <tr key={`${x.source}-${x.campaign}`} className="border-t border-line">
                          <td className="py-1.5 font-bold">{sourceLabel(x.source)}</td>
                          <td>{x.campaign}</td>
                          <td className="text-right">{fmt(x.visits)}</td>
                          <td className="text-right">{fmt(x.signups)}</td>
                          <td className="text-right">{pct(x.signups, x.visits)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
              <p className="mt-3 text-[13px] text-muted">
                &ldquo;In a family&rdquo; = started or joined one. &ldquo;Came back&rdquo; = opened FamJam again a day or more after signing up.
              </p>
            </div>
          </div>
        )}
      </Section>

      {/* ---------- Demographics ---------- */}
      <Section title="Who's signing up" note="Everyone who has an account, by their answers to the About-you questions." actions={<CsvLink report="demographics" query={params.query} />}>
        <div className="grid gap-6 md:grid-cols-2">
          {(
            [
              ["Family role", "family_role", byRole],
              ["Age", "age_range", byAge],
              ["Gender", "gender", byGender],
              ["How they heard about us", "referral_source", bySource],
              ["Top states", "region", (byRegion ?? []).slice(0, 10)],
            ] as const
          ).map(([title, dim, rows]) => (
            <div key={dim} className="break-inside-avoid">
              <h3 className="mb-2 text-[15px] font-extrabold uppercase tracking-wide text-muted">{title}</h3>
              <GroupBars rows={(rows ?? []).map((x) => ({ label: labelFor(dim, x.grp), value: x.users }))} />
            </div>
          ))}
        </div>
      </Section>

      {/* ---------- Usage by group ---------- */}
      <Section
        title="What each group does"
        note={`Activity in ${params.rangeLabel.toLowerCase()}. Darker cells = more activity within that column.`}
        actions={
          <>
            {DIMENSIONS.map((d) => (
              <Chip key={d.key} href={withParams({ dim: d.key })} active={params.dim === d.key}>
                {d.label}
              </Chip>
            ))}
            <CsvLink report="usage" query={params.query} />
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-separate border-spacing-0.5 text-[14px] tabular-nums">
            <thead>
              <tr className="text-muted">
                <th className="px-2 py-1 text-left">{DIMENSIONS.find((d) => d.key === params.dim)?.label}</th>
                {usageCols.map((c) => (
                  <th key={c.key} className="px-2 py-1 text-right">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.breakdown.length === 0 && (
                <tr><td colSpan={usageCols.length + 1} className="p-3 text-muted">No data yet.</td></tr>
              )}
              {r.breakdown.map((row) => (
                <tr key={row.grp}>
                  <th scope="row" className="whitespace-nowrap px-2 py-1.5 text-left font-bold">{labelFor(params.dim, row.grp)}</th>
                  {usageCols.map((c) => {
                    const v = Number(row[c.key] ?? 0);
                    return (
                      <td key={c.key} className="rounded px-2 py-1.5 text-right" style={heat(v, colMax(c.key))}>
                        {fmt(row[c.key] as number | null, c.digits ?? 0)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* ---------- Time of day ---------- */}
      <Section
        title="When families use FamJam"
        note={`All activity by hour, in each person's own time zone.${byHour.some(Boolean) ? ` Busiest hour: ${hourLabel(peakHour)}.` : ""}`}
        actions={<CsvLink report="time" query={params.query} />}
      >
        <ColumnChart
          label="Activity by hour of day"
          points={byHour.map((v, h) => ({ x: hourLabel(h), y: v, tip: `${hourLabel(h)}: ${fmt(v)} actions` }))}
        />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-[3px] text-[11px]">
            <thead>
              <tr>
                <th />
                {Array.from({ length: 24 }, (_, h) => (
                  <th key={h} className="font-semibold text-muted">{h % 3 === 0 ? hourLabel(h) : ""}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((day, d) => (
                <tr key={day}>
                  <th scope="row" className="pr-2 text-left text-[12px] font-bold">{day}</th>
                  {Array.from({ length: 24 }, (_, h) => {
                    const v = r.time.find((c) => c.dow === d && c.hour === h)?.events ?? 0;
                    return <td key={h} title={`${day} ${hourLabel(h)}: ${fmt(v)} actions`} className="h-6 rounded-[3px]" style={{ background: heat(v, cellMax).background }} />;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid gap-5 md:grid-cols-2">
        {/* ---------- Features ---------- */}
        <Section title="Feature use" note="Every tracked action in this period. New features appear here automatically." actions={<CsvLink report="features" query={params.query} />}>
          <table className="w-full text-[15px] tabular-nums">
            <thead>
              <tr className="text-left text-muted"><th className="py-1">Feature</th><th className="text-right">Times</th><th className="text-right">People</th></tr>
            </thead>
            <tbody>
              {r.features.length === 0 && <tr><td colSpan={3} className="py-2 text-muted">No activity yet.</td></tr>}
              {r.features.map((f) => (
                <tr key={f.feature} className="border-t border-line">
                  <td className="py-1.5">{FEATURE_LABELS[f.feature] ?? f.feature}</td>
                  <td className="text-right">{fmt(f.total)}</td>
                  <td className="text-right">{fmt(f.people)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        {/* ---------- Plans ---------- */}
        <Section title="Plans & upgrades" note="Paid plans aren't switched on yet. Family plans and Unlimited requests show demand before billing launches.">
          <GroupBars
            unit="families"
            rows={["free", "plus", "premium"].map((p) => ({ label: p[0]!.toUpperCase() + p.slice(1), value: o.plans?.[p] ?? 0 }))}
          />
          <p className="mt-4 text-[15px]">
            Family plan upgrades in this period: <b className="tabular-nums">{fmt(n("upgrades"))}</b>
          </p>
          <h3 className="mb-2 mt-5 text-[15px] font-extrabold uppercase tracking-wide text-muted">Unlimited members</h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[15px] tabular-nums">
            <dt>Unlimited members</dt><dd className="text-right font-bold">{fmt(r.unlimited.unlimited_members)}</dd>
            <dt>People in 2+ families</dt><dd className="text-right font-bold">{fmt(r.unlimited.people_at_limit)}</dd>
            <dt>Hit the 2-family limit</dt><dd className="text-right font-bold">{fmt(r.unlimited.limit_hits)}</dd>
            <dt>Asked for Unlimited</dt><dd className="text-right font-bold">{fmt(r.unlimited.requesters)} people</dd>
          </dl>
        </Section>
      </div>

      {/* ---------- Retention ---------- */}
      <Section
        title="Do people come back?"
        note="People grouped by the week they signed up, and the share who opened FamJam again in each following week. Blank = that week hasn't happened yet."
        actions={<CsvLink report="retention" query={params.query} />}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-separate border-spacing-0.5 text-[14px] tabular-nums">
            <thead>
              <tr className="text-muted">
                <th className="px-2 py-1 text-left">Signed up (week of)</th>
                <th className="px-2 py-1 text-right">People</th>
                {[1, 2, 3, 4].map((w) => <th key={w} className="px-2 py-1 text-right">Week {w}</th>)}
              </tr>
            </thead>
            <tbody>
              {r.retention.length === 0 && <tr><td colSpan={6} className="p-2 text-muted">No sign-ups in the last 8 weeks.</td></tr>}
              {r.retention.map((row) => (
                <tr key={row.cohort}>
                  <th scope="row" className="px-2 py-1.5 text-left font-bold">{periodLabel(row.cohort, "week")}</th>
                  <td className="px-2 text-right">{fmt(row.size)}</td>
                  {([row.w1, row.w2, row.w3, row.w4] as number[]).map((v, i) =>
                    row.weeks_elapsed > i ? (
                      <td key={i} className="rounded px-2 py-1.5 text-right" style={heat(v, 100)}>{fmt(v)}%</td>
                    ) : (
                      <td key={i} />
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <p className="pb-6 text-[13px] text-muted">
        Totals only — this dashboard never shows names, photos, posts or messages. Times are Central unless noted;
        &ldquo;active&rdquo; means the person opened FamJam. Location is approximate (from the network) and only to the state.
      </p>
    </main>
  );
}
