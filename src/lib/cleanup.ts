import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MEDIA_BUCKET } from "./supabase/env";

// Removing photo and video files when someone deletes what they shared.
// A file is only deleted when nothing points at it any more (a memory someone
// re-shared keeps its photo).

/** Every file a family member shared: post photos/videos, chat photos, stickers, profile photo. */
export async function sharedPaths(db: SupabaseClient, memberId: string): Promise<string[]> {
  const [posts, msgs, stickers, me] = await Promise.all([
    db.from("posts").select("post_media(storage_path)").eq("author_id", memberId),
    db.from("messages").select("media_path").eq("author_id", memberId).not("media_path", "is", null),
    db.from("family_stickers").select("storage_path").eq("created_by", memberId),
    db.from("family_members").select("avatar_path").eq("id", memberId).maybeSingle(),
  ]);
  const paths = [
    ...((posts.data ?? []) as { post_media: { storage_path: string }[] }[]).flatMap((p) => p.post_media.map((m) => m.storage_path)),
    ...(msgs.data ?? []).map((m) => m.media_path as string),
    ...(stickers.data ?? []).map((s) => s.storage_path as string),
    ...(me.data?.avatar_path ? [me.data.avatar_path as string] : []),
  ];
  return [...new Set(paths)];
}

/** Deletes the files in `paths` that nothing in the database uses any more. */
export async function removeUnreferenced(db: SupabaseClient, paths: string[]) {
  if (!paths.length) return;
  const [a, b, c, d] = await Promise.all([
    db.from("post_media").select("storage_path").in("storage_path", paths),
    db.from("messages").select("media_path").in("media_path", paths),
    db.from("family_stickers").select("storage_path").in("storage_path", paths),
    db.from("family_members").select("avatar_path").in("avatar_path", paths),
  ]);
  const used = new Set([
    ...(a.data ?? []).map((r) => r.storage_path),
    ...(b.data ?? []).map((r) => r.media_path),
    ...(c.data ?? []).map((r) => r.storage_path),
    ...(d.data ?? []).map((r) => r.avatar_path),
  ]);
  const gone = paths.filter((p) => !used.has(p));
  for (let i = 0; i < gone.length; i += 100) {
    await db.storage.from(MEDIA_BUCKET).remove(gone.slice(i, i + 100));
  }
}

/** Deletes every file in a family's folder (used when the whole family is deleted). */
export async function removeFamilyFiles(db: SupabaseClient, familyId: string) {
  for (const folder of [familyId, `${familyId}/avatars`, `${familyId}/stickers`, `${familyId}/chat`]) {
    for (;;) {
      const { data } = await db.storage.from(MEDIA_BUCKET).list(folder, { limit: 1000 });
      const files = (data ?? []).filter((f) => f.id).map((f) => `${folder}/${f.name}`);
      if (!files.length) break;
      await db.storage.from(MEDIA_BUCKET).remove(files);
      if (files.length < 1000) break;
    }
  }
}
