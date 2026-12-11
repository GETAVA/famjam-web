// Fun titles for members: a built-in list for friend groups and one for families.
// Stored as "t:<key>" (shown in each reader's language) or "c:<words>" (a custom title).

export type Kind = "family" | "friends";
type Preset = { key: string; emoji: string; en: string; es: string };

export const FRIEND_TITLES: Preset[] = [
  { key: "friend", emoji: "💛", en: "Friend", es: "Amigo/a" },
  { key: "bff", emoji: "💖", en: "BFF", es: "BFF" },
  { key: "planner", emoji: "📋", en: "The Planner", es: "Organiza todo" },
  { key: "late", emoji: "⏰", en: "Always Late", es: "Siempre llega tarde" },
  { key: "quiet", emoji: "🤫", en: "The Quiet One", es: "Habla poquito" },
  { key: "loud", emoji: "📢", en: "The Loud One", es: "Se oye hasta la esquina" },
  { key: "grump", emoji: "😤", en: "The Grump", es: "Siempre de malas" },
  { key: "party", emoji: "🎉", en: "Party Starter", es: "Alma de la fiesta" },
  { key: "hype", emoji: "📣", en: "Hype Friend", es: "Echa porras" },
  { key: "therapist", emoji: "🛋️", en: "The Therapist", es: "Da consejos" },
  { key: "drama", emoji: "🎭", en: "The Drama", es: "Pura novela" },
  { key: "ghost", emoji: "📵", en: "Never Texts Back", es: "Nunca contesta" },
  { key: "memes", emoji: "😂", en: "Meme Machine", es: "Manda memes" },
  { key: "foodie", emoji: "🌮", en: "The Foodie", es: "De buen comer" },
  { key: "photographer", emoji: "📸", en: "The Photographer", es: "Saca las fotos" },
  { key: "wildcard", emoji: "🃏", en: "Wildcard", es: "Impredecible" },
];

export const FAMILY_TITLES: Preset[] = [
  { key: "favorite", emoji: "👑", en: "The Favorite", es: "Consentido/a" },
  { key: "chef", emoji: "🍳", en: "Family Chef", es: "Chef de la familia" },
  { key: "comedian", emoji: "🤣", en: "The Comedian", es: "Pone el chiste" },
  { key: "tech", emoji: "💻", en: "Tech Support", es: "Soporte técnico" },
  { key: "storyteller", emoji: "📚", en: "The Storyteller", es: "Cuenta las historias" },
  { key: "gossip", emoji: "☕", en: "Knows All the Chisme", es: "Sabe todo el chisme" },
  { key: "peacemaker", emoji: "🕊️", en: "The Peacemaker", es: "Pone la paz" },
  { key: "baby", emoji: "🍼", en: "Baby of the Family", es: "Bebé de la familia" },
  { key: "hungry", emoji: "🌮", en: "Always Hungry", es: "Siempre con hambre" },
  { key: "early", emoji: "🐓", en: "Early Bird", es: "Madrugador/a" },
  { key: "nightowl", emoji: "🦉", en: "Night Owl", es: "Se desvela" },
  { key: "planner", emoji: "📋", en: "The Planner", es: "Organiza todo" },
  { key: "photographer", emoji: "📸", en: "The Photographer", es: "Saca las fotos" },
  { key: "hugger", emoji: "🤗", en: "Best Hugs", es: "Da los mejores abrazos" },
];

const ALL = new Map([...FRIEND_TITLES, ...FAMILY_TITLES].map((p) => [p.key, p]));

export const presetsFor = (kind: Kind) => (kind === "friends" ? FRIEND_TITLES : FAMILY_TITLES);

/** How a stored title reads, in a language. Null for no title. */
export function titleText(title: string | null | undefined, lang: "en" | "es"): { emoji: string; label: string } | null {
  if (!title) return null;
  if (title.startsWith("c:")) return { emoji: "", label: title.slice(2) };
  const p = ALL.get(title.slice(2));
  return p ? { emoji: p.emoji, label: lang === "es" ? p.es : p.en } : null;
}

/** "📋 The Planner" */
export function titleLine(title: string | null | undefined, lang: "en" | "es"): string | null {
  const t = titleText(title, lang);
  return t ? `${t.emoji ? `${t.emoji} ` : ""}${t.label}` : null;
}
