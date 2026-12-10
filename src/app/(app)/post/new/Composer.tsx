"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { BackIcon, CameraIcon, CloseIcon } from "@/components/Icons";
import { btnPrimary, btnSoft } from "@/components/ui";
import { getBrowserClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { createPost, type NewMedia } from "../../actions";

const MAX_FILES = 10;
const MAX_VIDEO_MB = 50;
const MAX_IMAGE_EDGE = 2048;

type Picked = { id: string; file: File; kind: "image" | "video"; preview: string };

/** Shrinks big phone photos before upload (saves storage and data). */
async function prepareImage(file: File): Promise<{ blob: Blob; width?: number; height?: number; ext: string; type: string }> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (blob) return { blob, width, height, ext: "jpg", type: "image/jpeg" };
  } catch {
    // Fall through and upload the original file.
  }
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  return { blob: file, ext, type: file.type || "image/jpeg" };
}

export function Composer({
  familyId,
  familyName,
  myName,
  challengePrompt,
}: {
  familyId: string;
  familyName: string;
  myName: string;
  challengePrompt: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [body, setBody] = useState("");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = status !== null;

  function onPick(files: FileList | null) {
    if (!files) return;
    setError(null);
    const next: Picked[] = [];
    for (const file of Array.from(files)) {
      const kind = file.type.startsWith("video/") ? "video" : file.type.startsWith("image/") ? "image" : null;
      if (!kind) continue;
      if (kind === "video" && file.size > MAX_VIDEO_MB * 1024 * 1024) {
        setError(`Videos need to be under ${MAX_VIDEO_MB} MB for now (about a minute of phone video).`);
        continue;
      }
      next.push({ id: crypto.randomUUID(), file, kind, preview: URL.createObjectURL(file) });
    }
    setPicked((cur) => [...cur, ...next].slice(0, MAX_FILES));
    if (inputRef.current) inputRef.current.value = "";
  }

  function remove(id: string) {
    setPicked((cur) => {
      const gone = cur.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.preview);
      return cur.filter((p) => p.id !== id);
    });
  }

  async function onShare() {
    if (!body.trim() && picked.length === 0) {
      setError("Add a photo, a video or a few words first.");
      return;
    }
    if (challengePrompt && picked.length === 0) {
      setError("Add a photo for the challenge first.");
      return;
    }
    setError(null);
    const supabase = getBrowserClient();
    const media: NewMedia[] = [];
    try {
      for (let i = 0; i < picked.length; i++) {
        const p = picked[i]!;
        setStatus(picked.length > 1 ? `Uploading ${i + 1} of ${picked.length}…` : "Uploading…");
        let blob: Blob = p.file;
        let ext = (p.file.name.split(".").pop() || "mp4").toLowerCase();
        let type = p.file.type;
        let width: number | undefined;
        let height: number | undefined;
        if (p.kind === "image") ({ blob, ext, type, width, height } = await prepareImage(p.file));
        const path = `${familyId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from(MEDIA_BUCKET)
          .upload(path, blob, { contentType: type, upsert: false });
        if (upErr) throw upErr;
        media.push({ path, kind: p.kind, width, height });
      }
      setStatus("Sharing…");
      const res = await createPost({ body, media, challenge: Boolean(challengePrompt) });
      if (res.error) throw new Error(res.error);
      router.push(challengePrompt ? "/games" : "/home");
      router.refresh();
    } catch (e) {
      setStatus(null);
      const msg = e instanceof Error ? e.message : "";
      setError(
        /size|too large|exceeded/i.test(msg)
          ? `That file is too big. Videos need to be under ${MAX_VIDEO_MB} MB for now.`
          : msg && !/fetch|network/i.test(msg)
            ? msg
            : "Couldn't share right now. Check your connection and try again.",
      );
    }
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-2 px-3 pb-2 pt-4">
        <Link
          href={challengePrompt ? "/games" : "/home"}
          aria-label="Back"
          className="flex h-12 w-12 items-center justify-center rounded-full"
        >
          <BackIcon />
        </Link>
        <h1 className="flex-1 font-display text-[22px] font-semibold">
          {challengePrompt ? "Enter the photo challenge" : `Share with ${familyName}`}
        </h1>
      </header>

      <div className="flex flex-col gap-4 px-4">
        {challengePrompt && (
          <div className="rounded-[22px] bg-ember p-4 text-white">
            <p className="text-[13px] font-extrabold uppercase tracking-wider">This week&rsquo;s challenge</p>
            <p className="font-display text-[24px] font-semibold leading-tight">{challengePrompt}</p>
          </div>
        )}
        <label htmlFor="body" className="sr-only">
          What&rsquo;s happening?
        </label>
        <textarea
          id="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={4000}
          rows={4}
          disabled={busy}
          placeholder={challengePrompt ? "Add a caption (optional)" : `What's new, ${myName.split(" ")[0]}?`}
          className="w-full resize-none rounded-[22px] border-[1.5px] border-line bg-white p-4 text-[18px] focus:border-ember focus:outline-none"
        />

        {picked.length > 0 && (
          <ul className="grid grid-cols-3 gap-2">
            {picked.map((p) => (
              <li key={p.id} className="relative aspect-square overflow-hidden rounded-2xl bg-peach">
                {p.kind === "video" ? (
                  <video src={p.preview} muted playsInline className="h-full w-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.preview} alt="Selected photo" className="h-full w-full object-cover" />
                )}
                {!busy && (
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    aria-label="Remove"
                    className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-lid/80 text-white"
                  >
                    <CloseIcon size={18} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <input
          ref={inputRef}
          id="media"
          type="file"
          accept="image/*,video/*"
          multiple
          className="sr-only"
          onChange={(e) => onPick(e.target.files)}
          disabled={busy || picked.length >= MAX_FILES}
        />
        <label htmlFor="media" className={`${btnSoft} cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <CameraIcon size={22} />
          {picked.length ? "Add more photos or videos" : "Add photos or videos"}
        </label>

        {error && (
          <p role="alert" className="font-bold text-ember">
            {error}
          </p>
        )}

        <button type="button" onClick={onShare} disabled={busy} className={`${btnPrimary} disabled:opacity-60`}>
          {status ?? (challengePrompt ? "Enter my photo" : "Share with the family")}
        </button>
        <p className="text-center text-[14px] text-muted">Only members of {familyName} can see this.</p>
      </div>
    </main>
  );
}
