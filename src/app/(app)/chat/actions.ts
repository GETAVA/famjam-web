"use server";

import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { requireFamily } from "@/lib/family";
import { removeUnreferenced } from "@/lib/cleanup";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import type { FamilySticker } from "@/lib/types";

/** Saves a sticker someone made from a family photo (the image is already uploaded). */
export async function createFamilySticker(input: { path: string; label: string }): Promise<FamilySticker | null> {
  const { family, me } = await requireFamily();
  if (!input.path.startsWith(`${family.id}/stickers/`) || !input.path.endsWith(".png")) return null;
  const label = input.label.trim().slice(0, 40) || null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("family_stickers")
    .insert({ family_id: family.id, created_by: me.id, storage_path: input.path, label })
    .select("id")
    .single();
  if (error || !data) return null;
  const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(input.path, 60 * 60 * 6);
  return { id: data.id, path: input.path, url: signed?.signedUrl ?? null, label, created_by: me.id };
}

/** Removes a family sticker (its maker or the family admin). Stickers already sent in chat stay. */
export async function deleteFamilySticker(id: string): Promise<boolean> {
  await requireFamily();
  const supabase = await createClient();
  const { data } = await supabase.from("family_stickers").delete().eq("id", id).select("storage_path");
  const path = data?.[0]?.storage_path as string | undefined;
  const db = adminClient();
  if (path && db) await removeUnreferenced(db, [path]);
  return Boolean(path);
}
