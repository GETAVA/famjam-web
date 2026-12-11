// Shared by the server and the settings screen (no server-only code here).
export type NotifKind = "joins" | "posts" | "chat" | "comments" | "hearts" | "games";
export const NOTIF_KINDS: NotifKind[] = ["joins", "posts", "chat", "comments", "hearts", "games"];

export type Prefs = {
  mode: "always" | "hours" | "off";
  start_hour: number;
  end_hour: number;
} & Record<NotifKind, boolean>;

export const DEFAULT_PREFS: Prefs = {
  mode: "always",
  start_hour: 8,
  end_hour: 21,
  joins: true,
  posts: true,
  chat: true,
  comments: true,
  hearts: false,
  games: true,
};
