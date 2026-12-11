export type Role = "admin" | "member" | "kid" | "former";

export type Family = {
  id: string;
  name: string;
  invite_code: string;
  plan: "free" | "plus" | "premium";
  member_limit: number;
  kind: "family" | "friends";
};

export type Member = {
  id: string;
  family_id: string;
  user_id: string | null;
  display_name: string;
  relationship: string | null;
  role: Role;
  managed_by: string | null;
  avatar_color: string;
  avatar_path: string | null;
  avatar_icon: string | null;
  avatar_url?: string | null;
  title?: string | null;
  created_at: string;
};

export type Membership = Member & { families: Family };

export type MediaItem = {
  id: string;
  storage_path: string;
  kind: "image" | "video";
  width: number | null;
  height: number | null;
  position: number;
  url?: string;
};

export type Comment = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  sticker?: string | null;
  media_path?: string | null;
};

export type Reaction = { member_id: string; sticker: string; media_path: string | null };

export type Post = {
  id: string;
  family_id: string;
  author_id: string;
  body: string;
  created_at: string;
  challenge_week?: string | null;
  challenge_prompt?: string | null;
  post_media: MediaItem[];
  comments: Comment[];
  hearts: { member_id: string }[];
  post_reactions?: Reaction[];
};

export type Message = {
  id: string;
  family_id: string;
  author_id: string;
  body: string;
  kind: "text" | "sticker" | "photo";
  sticker: string | null;
  media_path: string | null;
  created_at: string;
};

export type FamilySticker = { id: string; path: string; url: string | null; label: string | null; created_by: string | null };
