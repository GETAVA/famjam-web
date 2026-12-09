// The one-tap "About you" answers, and how they're labelled in the app and reports.
export const AGE_RANGES = [
  { value: "18-29", label: "18–29" },
  { value: "30-44", label: "30–44" },
  { value: "45-59", label: "45–59" },
  { value: "60-74", label: "60–74" },
  { value: "75+", label: "75+" },
] as const;

export const FAMILY_ROLES = [
  { value: "parent", label: "Parent" },
  { value: "grandparent", label: "Grandparent" },
  { value: "aunt_uncle", label: "Aunt / Uncle" },
  { value: "cousin", label: "Cousin" },
  { value: "sibling", label: "Brother / Sister" },
  { value: "other", label: "Other family" },
] as const;

export const GENDERS = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "nonbinary", label: "Non-binary" },
  { value: "prefer_not", label: "Prefer not to say" },
] as const;

export const REFERRAL_SOURCES = [
  { value: "family_invite", label: "A family member invited me" },
  { value: "social_media", label: "Social media" },
  { value: "friend", label: "A friend told me" },
  { value: "search", label: "Searching online" },
  { value: "other", label: "Somewhere else" },
] as const;

const PLATFORMS = [
  { value: "ios", label: "iPhone / iPad" },
  { value: "android", label: "Android" },
  { value: "mac", label: "Mac" },
  { value: "windows", label: "Windows PC" },
  { value: "other", label: "Other device" },
];

const ALL: Record<string, readonly { value: string; label: string }[]> = {
  age_range: AGE_RANGES,
  family_role: FAMILY_ROLES,
  gender: GENDERS,
  referral_source: REFERRAL_SOURCES,
  device: PLATFORMS,
};

/** Human label for a stored value ("aunt_uncle" → "Aunt / Uncle"). */
export function labelFor(dim: string, value: string): string {
  return ALL[dim]?.find((o) => o.value === value)?.label ?? value;
}

export function isValid(list: readonly { value: string }[], v: string): boolean {
  return list.some((o) => o.value === v);
}
