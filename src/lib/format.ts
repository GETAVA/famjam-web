const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "2 hours ago", "yesterday", or a date for older things. */
export function timeAgo(iso: string, now = Date.now()): string {
  const diffSec = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 45) return "just now";
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(diffSec / 86400), "day");
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  // "Grandma Linda" → "L" reads better than "GL" on a small circle.
  const skip = ["grandma", "grandpa", "aunt", "uncle", "cousin", "nana", "papa"];
  const main = parts.length > 1 && skip.includes(parts[0].toLowerCase()) ? parts[1] : parts[0];
  return main[0]!.toUpperCase();
}

/** Only allow redirects back into this site. */
export function safeNext(next: string | null | undefined, fallback = "/home"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

export function friendlyError(message: string | undefined): string {
  if (!message) return "Something went wrong. Please try again.";
  if (message.includes("FAMILY_FULL"))
    return "This family is full on the free plan. Ask the family admin to make room.";
  if (message.includes("FAMILY_LIMIT"))
    return "Free accounts can be part of 2 families. Become an Unlimited member to join more.";
  if (message.includes("INVITE_NOT_FOUND")) return "That invite link isn't working anymore. Ask for a new one.";
  if (message.includes("NOT_SIGNED_IN")) return "Please sign in first.";
  if (message.includes("NOT_ADMIN")) return "Only the family admin can do that.";
  return "Something went wrong. Please try again.";
}
