"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { AVATAR_COLORS, AVATAR_ICONS, AvatarGlyph } from "@/components/AvatarIcons";
import { useT } from "@/components/LangProvider";
import { BackIcon, CameraIcon } from "@/components/Icons";
import { btnPrimary, btnSecondary, field, label } from "@/components/ui";
import { getBrowserClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { saveProfile, type ProfileTarget } from "../actions";

type EditedMember = {
  id: string;
  familyId: string;
  name: string;
  relationship: string;
  color: string;
  icon: string | null;
  url: string | null;
  isSelf: boolean;
};

/** Crops the middle square of a photo and shrinks it to a small profile picture. */
async function squarePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const out = 360;
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  canvas
    .getContext("2d")!
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("photo");
  return blob;
}

export function ProfileEditor({
  member,
  familyName,
  myMemberships,
}: {
  member: EditedMember;
  familyName: string;
  myMemberships: { memberId: string; familyId: string; familyName: string }[];
}) {
  const router = useRouter();
  const t = useT();
  const [name, setName] = useState(member.name);
  const [relationship, setRelationship] = useState(member.relationship);
  const [color, setColor] = useState(member.color);
  const [icon, setIcon] = useState<string | null>(member.icon);
  const [photo, setPhoto] = useState<{ blob: Blob; preview: string } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [applyAll, setApplyAll] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shownUrl = photo?.preview ?? (removePhoto ? null : member.url);

  async function onPhoto(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    try {
      const blob = await squarePhoto(file);
      if (photo) URL.revokeObjectURL(photo.preview);
      setPhoto({ blob, preview: URL.createObjectURL(blob) });
      setRemovePhoto(false);
    } catch {
      setError(t.profile.photoFailed);
    }
  }

  function chooseIcon(next: string | null) {
    setIcon(next);
    // Picking an icon means "use this instead of a photo".
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto(null);
    if (member.url) setRemovePhoto(true);
  }

  async function onSave() {
    setBusy(true);
    setError(null);
    try {
      const everywhere = member.isSelf && applyAll && myMemberships.length > 1;
      const families = everywhere
        ? myMemberships
        : [{ memberId: member.id, familyId: member.familyId, familyName }];
      const targets: ProfileTarget[] = [];
      for (const f of families) {
        let avatarPath: string | null | undefined;
        if (photo) {
          // Store a copy in each family's private folder, so only that family can see it.
          avatarPath = `${f.familyId}/avatars/${crypto.randomUUID()}.jpg`;
          const { error: upErr } = await getBrowserClient()
            .storage.from(MEDIA_BUCKET)
            .upload(avatarPath, photo.blob, { contentType: "image/jpeg", upsert: false });
          if (upErr) throw upErr;
        } else if (removePhoto) {
          avatarPath = null;
        }
        targets.push({ memberId: f.memberId, avatarPath });
      }
      const res = await saveProfile({ editedMemberId: member.id, displayName: name, relationship, icon, color, targets });
      if (res.error) throw new Error(res.error);
      router.push("/family");
      router.refresh();
    } catch (e) {
      setBusy(false);
      const msg = e instanceof Error ? e.message : "";
      setError(msg && !/fetch|network|photo/i.test(msg) ? msg : t.profile.saveFailed);
    }
  }

  return (
    <main className="flex flex-col pb-6">
      <header className="flex items-center gap-2 px-3 pb-2 pt-4">
        <Link href="/family" aria-label={t.profile.backToFamily} className="flex h-12 w-12 items-center justify-center rounded-full">
          <BackIcon />
        </Link>
        <h1 className="font-display text-[22px] font-semibold">{member.isSelf ? t.profile.titleSelf : t.profile.titleOther(member.name)}</h1>
      </header>

      <div className="flex flex-col gap-6 px-4">
        <div className="flex flex-col items-center gap-3 pt-2">
          <Avatar name={name || "?"} color={color} url={shownUrl} icon={icon} size={128} />
          <div className="flex flex-wrap justify-center gap-2">
            <label htmlFor="photo" className={`${btnPrimary} cursor-pointer`}>
              <CameraIcon size={22} />
              {shownUrl ? t.profile.changePhoto : t.profile.addPhoto}
            </label>
            <input id="photo" type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files)} disabled={busy} />
            {shownUrl && (
              <button
                type="button"
                className={btnSecondary}
                disabled={busy}
                onClick={() => {
                  if (photo) URL.revokeObjectURL(photo.preview);
                  setPhoto(null);
                  setRemovePhoto(true);
                }}
              >
                {t.profile.removePhoto}
              </button>
            )}
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 font-display text-[20px] font-semibold">{t.profile.pickIcon}</legend>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
            <button
              type="button"
              onClick={() => chooseIcon(null)}
              aria-pressed={!icon && !shownUrl}
              aria-label={t.profile.justInitial}
              className={`flex aspect-square items-center justify-center rounded-2xl border-2 text-[20px] font-extrabold ${
                !icon && !shownUrl ? "border-ember bg-peach" : "border-line bg-white"
              }`}
            >
              {(name.trim()[0] ?? "A").toUpperCase()}
            </button>
            {AVATAR_ICONS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => chooseIcon(n)}
                aria-pressed={icon === n && !shownUrl}
                aria-label={t.profile.icons[n] ?? n}
                className={`flex aspect-square items-center justify-center rounded-2xl border-2 text-lid ${
                  icon === n && !shownUrl ? "border-ember bg-peach" : "border-line bg-white"
                }`}
              >
                <AvatarGlyph name={n} size={28} />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-display text-[20px] font-semibold">{t.profile.color}</legend>
          <div className="flex flex-wrap gap-3">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-pressed={color === c}
                aria-label={t.profile.colorN(AVATAR_COLORS.indexOf(c) + 1)}
                className="h-12 w-12 rounded-full"
                style={{ background: c, boxShadow: color === c ? `0 0 0 3px #FFF6EE, 0 0 0 6px ${c}` : undefined }}
              />
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-4">
          <div>
            <label htmlFor="name" className={label}>
              {t.profile.nameIn(familyName)}
            </label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={field} />
          </div>
          <div>
            <label htmlFor="rel" className={label}>
              {member.isSelf ? t.profile.whoToThem : t.profile.label} <span className="font-semibold text-muted">{t.common.optional}</span>
            </label>
            <input id="rel" value={relationship} onChange={(e) => setRelationship(e.target.value)} maxLength={40} className={field} />
          </div>
        </div>

        {member.isSelf && myMemberships.length > 1 && (
          <label className="flex items-start gap-3 rounded-2xl bg-white p-4">
            <input type="checkbox" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)} className="mt-1 h-6 w-6 accent-[#C2410C]" />
            <span>
              <b>{t.profile.useEverywhere}</b>
              <span className="block text-[15px] text-muted">{myMemberships.map((m) => m.familyName).join(", ")}</span>
            </span>
          </label>
        )}

        {error && (
          <p role="alert" className="font-bold text-ember">
            {error}
          </p>
        )}
        <button type="button" onClick={onSave} disabled={busy || !name.trim()} className={`${btnPrimary} disabled:opacity-60`}>
          {busy ? t.profile.saving : member.isSelf ? t.profile.saveSelf : t.profile.saveOther(member.name.split(" ")[0] ?? member.name)}
        </button>
      </div>
    </main>
  );
}
