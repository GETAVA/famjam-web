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

// Spanish, in the same order as PROMPTS.
export const PROMPTS_ES = [
  "Algo naranja",
  "Lo que ves ahora mismo",
  "¿Qué hay de cenar hoy?",
  "Tu taza favorita",
  "Una foto de antes del 2000",
  "Algo que te hizo sonreír esta semana",
  "Tus zapatos de hoy",
  "Una mascota, tuya o del vecino",
  "El cielo donde estás",
  "Tu lugar favorito de la casa",
  "Algo que hiciste tú",
  "Una receta familiar en preparación",
  "Manos trabajando",
  "Algo viejo que todavía te encanta",
  "Tu rutina de la mañana",
  "Una foto tuya a la edad de tus nietos",
  "Algo que está creciendo",
  "Tu libro o programa favorito del momento",
  "Una selfie con alguien que quieres",
  "Tu carro, bici o lo que manejas",
  "Algo azul",
  "Un momento de noche de juegos",
  "Dónde estuviste este fin de semana",
  "Tu botana favorita",
  "Una cara chistosa",
  "Algo que te recuerda a la familia",
] as const satisfies readonly string[] & { length: (typeof PROMPTS)["length"] };

// Friend groups get their own prompts.
export const FRIEND_PROMPTS = [
  "Your current mood",
  "A throwback from a trip",
  "What you're wearing today",
  "Your go-to drink order",
  "Your best selfie this month",
  "The view from where you are",
  "Something that made you laugh",
  "Your Friday night",
  "Your guilty-pleasure snack",
  "A photo that sums up your week",
  "Your workspace right now",
  "The song on repeat (screenshot it)",
  "Something pink",
  "Your shoes today",
  "Your pet or dream pet",
  "What's in your bag",
  "The last thing you cooked",
  "Your happy place",
  "An old photo of the group",
  "Your phone's wallpaper",
  "Something you bought recently",
  "Sunday vibes",
  "Your best angle",
  "Something that reminds you of us",
] as const;

export const FRIEND_PROMPTS_ES = [
  "Tu estado de ánimo ahorita",
  "Un recuerdo de algún viaje",
  "Lo que traes puesto hoy",
  "Lo que siempre pides de tomar",
  "Tu mejor selfie del mes",
  "Lo que ves desde donde estás",
  "Algo que te hizo reír",
  "Tu viernes en la noche",
  "Tu antojo culposo",
  "Una foto que resume tu semana",
  "Tu lugar de trabajo ahorita",
  "La canción que no dejas de oír (captura de pantalla)",
  "Algo rosa",
  "Tus zapatos de hoy",
  "Tu mascota o la que sueñas tener",
  "Lo que traes en tu bolsa",
  "Lo último que cocinaste",
  "Tu lugar feliz",
  "Una foto vieja del grupo",
  "El fondo de pantalla de tu teléfono",
  "Algo que compraste hace poco",
  "Vibras de domingo",
  "Tu mejor ángulo",
  "Algo que te recuerda a nosotros",
] as const satisfies readonly string[] & { length: (typeof FRIEND_PROMPTS)["length"] };

/** A prompt saved on a post (always stored in English) shown in the reader's language. */
export function localizePrompt(stored: string, lang: "en" | "es"): string {
  if (lang === "en") return stored;
  const i = (PROMPTS as readonly string[]).indexOf(stored);
  if (i >= 0) return PROMPTS_ES[i]!;
  const j = (FRIEND_PROMPTS as readonly string[]).indexOf(stored);
  return j >= 0 ? FRIEND_PROMPTS_ES[j]! : stored;
}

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
  return { key: `${year}-W${String(week).padStart(2, "0")}`, n: year * 53 + week };
}

export type ChallengeWeek = {
  key: string;
  /** In the reader's language. */
  prompt: string;
  /** Always English: this is what's saved on challenge posts. */
  promptEn: string;
  startLabel: string;
  endLabel: string;
};

function describe(day: Date, lang: "en" | "es", kind: "family" | "friends"): ChallengeWeek {
  const { key, n } = keyFor(day);
  const en: readonly string[] = kind === "friends" ? FRIEND_PROMPTS : PROMPTS;
  const es: readonly string[] = kind === "friends" ? FRIEND_PROMPTS_ES : PROMPTS_ES;
  const index = n % en.length;
  const monday = new Date(day);
  monday.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const fmt = (x: Date) =>
    x.toLocaleDateString(lang === "es" ? "es-US" : "en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return {
    key,
    prompt: lang === "es" ? es[index]! : en[index]!,
    promptEn: en[index]!,
    startLabel: fmt(monday),
    endLabel: fmt(sunday),
  };
}

/** This week's and last week's challenge. */
export function challengeWeeks(now = new Date(), lang: "en" | "es" = "en", kind: "family" | "friends" = "family") {
  const today = centralToday(now);
  const lastWeekDay = new Date(today);
  lastWeekDay.setUTCDate(today.getUTCDate() - 7);
  const daysLeft = 6 - ((today.getUTCDay() + 6) % 7); // days after today until Sunday
  return { current: describe(today, lang, kind), previous: describe(lastWeekDay, lang, kind), daysLeft };
}
