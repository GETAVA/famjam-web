export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  // "Grandma Linda" → "L" reads better than "GL" on a small circle.
  const skip = ["grandma", "grandpa", "aunt", "uncle", "cousin", "nana", "papa", "abuela", "abuelo", "tía", "tia", "tío", "tio", "prima", "primo", "tata", "mamá", "papá"];
  const main = parts.length > 1 && skip.includes(parts[0].toLowerCase()) ? parts[1] : parts[0];
  return main[0]!.toUpperCase();
}

/** Only allow redirects back into this site. */
export function safeNext(next: string | null | undefined, fallback = "/home"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
