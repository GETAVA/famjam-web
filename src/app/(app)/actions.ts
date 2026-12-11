"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireFamily } from "@/lib/family";
import { friendlyError } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { challengeWeeks } from "@/lib/challenge";

// ---------- Feed ----------

export type NewMedia = { path: string; kind: "image" | "video"; width?: number; height?: number };

export async function createPost(input: { body: string; media: NewMedia[]; challenge?: boolean }): Promise<{ error?: string }> {
  const { family, me } = await requireFamily();
  const tr = await getT();
  const body = input.body.trim().slice(0, 4000);
  const media = input.media.filter((m) => m.path.startsWith(`${family.id}/`)).slice(0, 10);
  if (!body && media.length === 0) return { error: tr.composer.errEmpty };
  if (input.challenge && media.length === 0) return { error: tr.composer.errChallenge };
  const week = input.challenge ? challengeWeeks().current : null;

  const supabase = await createClient();
  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      family_id: family.id,
      author_id: me.id,
      body,
      challenge_week: week?.key ?? null,
      challenge_prompt: week?.promptEn ?? null,
    })
    .select("id")
    .single();
  if (error || !post) return { error: friendlyError(error?.message, tr) };

  if (media.length) {
    const { error: mediaError } = await supabase.from("post_media").insert(
      media.map((m, i) => ({
        post_id: post.id,
        family_id: family.id,
        storage_path: m.path,
        kind: m.kind,
        width: m.width ?? null,
        height: m.height ?? null,
        position: i,
      })),
    );
    if (mediaError) return { error: friendlyError(mediaError.message, tr) };
  }
  revalidatePath("/home");
  if (week) revalidatePath("/games");
  return {};
}

/** Share an "on this day" memory to the feed again, as a new post by the person sharing it. */
export async function shareMemory(formData: FormData) {
  const { family, me } = await requireFamily();
  const postId = String(formData.get("postId"));
  const years = Math.max(1, Number(formData.get("years")) || 1);
  const supabase = await createClient();
  // Privacy rules only return media from this person's own families; the family check keeps it to this one.
  const { data: media } = await supabase
    .from("post_media")
    .select("storage_path, kind, width, height, position")
    .eq("post_id", postId)
    .eq("family_id", family.id)
    .order("position", { ascending: true });
  if (!media?.length) return;

  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      family_id: family.id,
      author_id: me.id,
      body: (await getT()).memories.repostBody(years),
    })
    .select("id")
    .single();
  if (error || !post) return;
  await supabase.from("post_media").insert(
    media.map((m, i) => ({
      post_id: post.id,
      family_id: family.id,
      storage_path: m.storage_path,
      kind: m.kind,
      width: m.width,
      height: m.height,
      position: i,
    })),
  );
  revalidatePath("/home");
  redirect("/home");
}

/** Vote for a photo challenge entry (tap again to take the vote back). */
export async function castVote(formData: FormData) {
  const { family, me } = await requireFamily();
  const postId = String(formData.get("postId"));
  const week = challengeWeeks().current.key;
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("challenge_votes")
    .select("post_id")
    .eq("family_id", family.id)
    .eq("week", week)
    .eq("voter_id", me.id)
    .maybeSingle();
  await supabase.from("challenge_votes").delete().eq("family_id", family.id).eq("week", week).eq("voter_id", me.id);
  if (existing?.post_id !== postId) {
    await supabase.from("challenge_votes").insert({ family_id: family.id, week, voter_id: me.id, post_id: postId });
  }
  revalidatePath("/games");
}

export async function toggleHeart(formData: FormData) {
  const { family, me } = await requireFamily();
  const postId = String(formData.get("postId"));
  const hearted = formData.get("hearted") === "1";
  const supabase = await createClient();
  if (hearted) {
    await supabase.from("hearts").delete().eq("post_id", postId).eq("member_id", me.id);
  } else {
    await supabase.from("hearts").insert({ post_id: postId, member_id: me.id, family_id: family.id });
  }
  revalidatePath("/home");
}

export async function addComment(formData: FormData) {
  const { family, me } = await requireFamily();
  const postId = String(formData.get("postId"));
  const body = String(formData.get("body") ?? "").trim().slice(0, 2000);
  if (!body) return;
  const supabase = await createClient();
  await supabase.from("comments").insert({ post_id: postId, family_id: family.id, author_id: me.id, body });
  revalidatePath("/home");
}

export async function deletePost(formData: FormData) {
  await requireFamily();
  const postId = String(formData.get("postId"));
  const supabase = await createClient();
  await supabase.from("posts").delete().eq("id", postId);
  revalidatePath("/home");
}

// ---------- Family ----------

export type FamilyFormState = { error?: string; ok?: string };

export async function addKid(_prev: FamilyFormState, formData: FormData): Promise<FamilyFormState> {
  const { family, me } = await requireFamily();
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const relationship = String(formData.get("relationship") ?? "").trim().slice(0, 40);
  const tr = await getT();
  if (!name) return { error: tr.family.errChildName };
  const supabase = await createClient();
  const { error } = await supabase.from("family_members").insert({
    family_id: family.id,
    user_id: null,
    display_name: name,
    relationship: relationship || null,
    role: "kid",
    managed_by: me.id,
  });
  if (error) return { error: friendlyError(error.message, tr) };
  revalidatePath("/family");
  return { ok: tr.family.added(name) };
}

export async function removeMember(formData: FormData) {
  await requireFamily();
  const memberId = String(formData.get("memberId"));
  const supabase = await createClient();
  await supabase.from("family_members").delete().eq("id", memberId);
  revalidatePath("/family");
}

export async function resetInvite() {
  const { family } = await requireFamily();
  const supabase = await createClient();
  await supabase.rpc("reset_invite", { p_family: family.id });
  revalidatePath("/family");
}

export async function leaveFamily() {
  const { me } = await requireFamily();
  const supabase = await createClient();
  await supabase.from("family_members").delete().eq("id", me.id);
  redirect("/home");
}

// ---------- Profile picture / icon ----------

export type ProfileTarget = { memberId: string; avatarPath?: string | null };

export async function saveProfile(input: {
  editedMemberId: string;
  displayName: string;
  relationship: string;
  icon: string | null;
  color: string;
  targets: ProfileTarget[];
}): Promise<{ error?: string }> {
  const { me, memberships } = await requireFamily();
  const { AVATAR_COLORS, AVATAR_ICONS } = await import("@/components/AvatarIcons");
  const icon = input.icon && (AVATAR_ICONS as readonly string[]).includes(input.icon) ? input.icon : null;
  const color = AVATAR_COLORS.includes(input.color) ? input.color : me.avatar_color;
  const name = input.displayName.trim().slice(0, 60);
  const tr = await getT();
  if (!name) return { error: tr.profile.errName };

  // Only the edited profile, or the person's own profiles in their other families.
  const allowed = new Set([input.editedMemberId, ...memberships.map((m) => m.id)]);
  const targets = input.targets.filter((t) => allowed.has(t.memberId));

  const supabase = await createClient();
  const { error } = await supabase
    .from("family_members")
    .update({ display_name: name, relationship: input.relationship.trim().slice(0, 40) || null })
    .eq("id", input.editedMemberId);
  if (error) return { error: friendlyError(error.message, tr) };

  for (const t of targets) {
    const changes: Record<string, string | null> = { avatar_icon: icon, avatar_color: color };
    if (t.avatarPath !== undefined) changes.avatar_path = t.avatarPath;
    const { error: e } = await supabase.from("family_members").update(changes).eq("id", t.memberId);
    if (e) return { error: friendlyError(e.message, tr) };
  }
  revalidatePath("/", "layout");
  return {};
}
