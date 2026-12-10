// The weekly family photo challenge: one prompt per week, Monday–Sunday (Central time).

export const PROMPTS = [
  "Something orange",
  "Your view right now",
  "What's for dinner tonight?",
  "Your favorite mug or cup",
  "A throwback photo from before 2000",
  "Something that made you smile this week",
  "Your shoes today",
  "A pet — yours or a neighbor's",
  "The sky where you are",
  "Your favorite spot at home",
  "Something you made",
  "A family recipe in progress",
  "Hands at work",
  "Something old you still love",
  "Your morning routine",
  "A photo of you at the grandkids' age",
  "Something growing",
  "Your favorite book or show right now",
  "A selfie with someone you love",
  "Your car, bike or ride",
  "Something blue",
  "A game night moment",
  "Where you were this weekend",
  "Your favorite snack",
  "A silly face",
  "Something that reminds you of family",
] as const;

const TZ = "America/Chicago";

/** Today's calendar date in Central time, as a UTC-midnight Date. */
function centralToday(now: Date): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return new Date(`${ymd}T00:00:00Z`);
}

function isoWeek(d: Date): { year: number; week: number } {
  const thursday = (x: Date) => {
    const t = new Date(x);
    t.setUTCDate(t.getUTCDate() + 3 - ((t.getUTCDay() + 6) % 7));
    return t;
  };
  const t = thursday(d);
  const year = t.getUTCFullYear();
  const first = thursday(new Date(Date.UTC(year, 0, 4)));
  return { year, week: 1 + Math.round((t.getTime() - first.getTime()) / (7 * 86_400_000)) };
}

function keyFor(d: Date) {
  const { year, week } = isoWeek(d);
  return { key: `${year}-W${String(week).padStart(2, "0")}`, index: (year * 53 + week) % PROMPTS.length };
}

export type ChallengeWeek = { key: string; prompt: string; startLabel: string; endLabel: string };

function describe(day: Date): ChallengeWeek {
  const { key, index } = keyFor(day);
  const monday = new Date(day);
  monday.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const fmt = (x: Date) => x.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return { key, prompt: PROMPTS[index]!, startLabel: fmt(monday), endLabel: fmt(sunday) };
}

/** This week's and last week's challenge. */
export function challengeWeeks(now = new Date()) {
  const today = centralToday(now);
  const lastWeekDay = new Date(today);
  lastWeekDay.setUTCDate(today.getUTCDate() - 7);
  const daysLeft = 6 - ((today.getUTCDay() + 6) % 7); // days after today until Sunday
  return { current: describe(today), previous: describe(lastWeekDay), daysLeft };
}
