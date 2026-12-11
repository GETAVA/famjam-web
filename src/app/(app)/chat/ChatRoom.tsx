"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { CameraIcon, CloseIcon, PlusIcon, SendIcon, SmileIcon } from "@/components/Icons";
import { FamSticker } from "@/components/FamSticker";
import { getBrowserClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { STICKER_IDS } from "@/lib/stickers";
import type { FamilySticker, Message } from "@/lib/types";
import type { Dict } from "@/lib/i18n";
import { useT } from "@/components/LangProvider";
import { titleLine } from "@/lib/titles";
import { notifyChatMessage } from "../notify-actions";
import { deleteFamilySticker } from "./actions";
import { StickerMaker } from "./StickerMaker";

type MemberLite = { id: string; name: string; color: string; url: string | null; icon: string | null; title?: string | null };

const COLUMNS = "id, family_id, author_id, body, kind, sticker, media_path, created_at";
const MAX_PHOTO_EDGE = 1600;

function dayLabel(iso: string, t: Dict) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return t.time.today;
  if (d.toDateString() === yesterday.toDateString()) return t.time.yesterday;
  return d.toLocaleDateString(t.locale, { weekday: "long", month: "short", day: "numeric" });
}

function clock(iso: string, t: Dict) {
  return new Date(iso).toLocaleTimeString(t.locale, { hour: "numeric", minute: "2-digit" });
}

/** Shrinks a phone photo before sending it in chat. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (blob) return blob;
  } catch {
    // fall through
  }
  return file;
}

export function ChatRoom({
  familyId,
  familyName,
  me,
  members,
  initial,
  initialUrls,
  initialStickers,
  isFamilyAdmin,
}: {
  familyId: string;
  familyName: string;
  me: { id: string };
  members: MemberLite[];
  initial: Message[];
  initialUrls: Record<string, string>;
  initialStickers: FamilySticker[];
  isFamilyAdmin: boolean;
}) {
  const t = useT();
  const [messages, setMessages] = useState<Message[]>(initial);
  const [urls, setUrls] = useState<Record<string, string>>(initialUrls);
  const [stickers, setStickers] = useState<FamilySticker[]>(initialStickers);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tray, setTray] = useState<null | "famjam" | "family">(null);
  const [making, setMaking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  function add(msg: Message) {
    setMessages((cur) => (cur.some((m) => m.id === msg.id) ? cur : [...cur, msg]));
  }

  async function ensureUrl(path: string | null) {
    if (!path || urls[path]) return;
    const { data } = await getBrowserClient().storage.from(MEDIA_BUCKET).createSignedUrl(path, 60 * 60 * 6);
    if (data?.signedUrl) setUrls((u) => ({ ...u, [path]: data.signedUrl }));
  }

  // Live updates: new messages from anyone in the family appear right away.
  useEffect(() => {
    const supabase = getBrowserClient();
    const channel = supabase
      .channel(`family-chat-${familyId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `family_id=eq.${familyId}` },
        (payload: { new: Record<string, unknown> }) => {
          const m = payload.new as unknown as Message;
          add(m);
          void ensureUrl(m.media_path);
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  /** Saves a message, shows it, and lets the family know. */
  async function post(row: Partial<Message>): Promise<boolean> {
    const { data, error: err } = await getBrowserClient()
      .from("messages")
      .insert({ family_id: familyId, author_id: me.id, ...row })
      .select(COLUMNS)
      .single();
    if (err || !data) {
      setError(t.chat.failed);
      return false;
    }
    add(data as Message);
    void notifyChatMessage((data as Message).id);
    return true;
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    if (await post({ body: body.slice(0, 4000) })) setText("");
    setSending(false);
  }

  async function sendSticker(row: Partial<Message>) {
    setTray(null);
    setError(null);
    await post({ body: "", kind: "sticker", ...row });
  }

  async function sendPhoto(files: FileList | null) {
    const file = files?.[0];
    if (photoRef.current) photoRef.current.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    setError(null);
    setStatus(t.stickers.sendingPhoto);
    try {
      const blob = await shrink(file);
      const path = `${familyId}/chat/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await getBrowserClient().storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
      if (upErr) throw upErr;
      setUrls((u) => ({ ...u, [path]: URL.createObjectURL(blob) }));
      if (!(await post({ body: "", kind: "photo", media_path: path }))) throw new Error("save");
    } catch {
      setError(t.stickers.photoFailed);
    } finally {
      setStatus(null);
    }
  }

  async function removeSticker(id: string) {
    if (await deleteFamilySticker(id)) setStickers((cur) => cur.filter((s) => s.id !== id));
  }

  function content(m: Message, mine: boolean) {
    if (m.kind === "sticker" && m.sticker) {
      if (m.sticker.startsWith("fj:")) return <FamSticker id={m.sticker.slice(3)} size={132} />;
      const url = m.media_path ? urls[m.media_path] : undefined;
      // eslint-disable-next-line @next/next/no-img-element
      return url ? <img src={url} alt={t.stickers.open} width={132} height={132} className="h-[132px] w-[132px]" /> : <span className="block h-[132px] w-[132px]" />;
    }
    if (m.kind === "photo") {
      const url = m.media_path ? urls[m.media_path] : undefined;
      return url ? (
        <a href={url} target="_blank" rel="noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={t.stickers.sentPhoto} loading="lazy" className="max-h-72 max-w-[240px] rounded-[18px] bg-peach object-cover" />
        </a>
      ) : (
        <span className="block h-40 w-56 rounded-[18px] bg-peach" />
      );
    }
    return (
      <p
        className={`whitespace-pre-wrap break-words px-4 py-2.5 text-[17px] ${
          mine ? "rounded-[18px_18px_6px_18px] bg-ember text-white" : "rounded-[18px_18px_18px_6px] bg-white shadow-[0_1px_4px_rgba(67,20,7,0.06)]"
        }`}
      >
        {m.body}
      </p>
    );
  }

  return (
    <main className="flex min-h-[calc(100dvh-6rem)] flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-white px-5 pb-3 pt-6">
        <h1 className="font-display text-[26px] font-semibold leading-tight">{t.chat.title}</h1>
        <p className="text-[14px] font-semibold text-muted">{t.chat.everyone(familyName)}</p>
      </header>

      <ol className="flex flex-1 flex-col gap-3 px-4 py-4" aria-live="polite">
        {messages.length === 0 && <li className="mt-10 text-center text-muted">{t.chat.empty}</li>}
        {messages.map((m, i) => {
          const mine = m.author_id === me.id;
          const who = byId.get(m.author_id);
          const day = dayLabel(m.created_at, t);
          const showDay = i === 0 || dayLabel(messages[i - 1]!.created_at, t) !== day;
          return (
            <li key={m.id} className="flex flex-col gap-3">
              {showDay && (
                <span className="self-center rounded-xl bg-peach px-3 py-1 text-[13px] font-extrabold text-muted">{day}</span>
              )}
              {mine ? (
                <div className="flex max-w-[80%] flex-col items-end gap-1 self-end">
                  {content(m, true)}
                  <span className="text-[13px] text-muted">{clock(m.created_at, t)}</span>
                </div>
              ) : (
                <div className="flex max-w-[85%] items-end gap-2">
                  <Avatar name={who?.name ?? "?"} color={who?.color ?? "#7A4B35"} url={who?.url} icon={who?.icon} size={34} />
                  <div className="min-w-0">
                    <p className="mb-0.5 ml-1 text-[13px] font-extrabold text-muted">
                      {who?.name ?? t.common.formerMember}
                      {who?.title && <span className="font-bold"> · {titleLine(who.title, t.lang)}</span>} · {clock(m.created_at, t)}
                    </p>
                    {content(m, false)}
                  </div>
                </div>
              )}
            </li>
          );
        })}
        <div ref={bottomRef} />
      </ol>

      {(error || status) && (
        <p role={error ? "alert" : "status"} className={`px-4 py-2 font-bold ${error ? "text-ember" : "text-muted"}`}>
          {error ?? status}
        </p>
      )}

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] border-t border-line bg-white">
        {tray && (
          <div className="max-h-[46dvh] overflow-y-auto border-b border-line px-3 pb-3 pt-2">
            <div className="mb-2 flex items-center gap-2">
              {(["famjam", "family"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTray(tab)}
                  aria-pressed={tray === tab}
                  className={`min-h-10 rounded-full px-4 text-[15px] font-extrabold ${tray === tab ? "bg-ember text-white" : "bg-peach text-lid-soft"}`}
                >
                  {tab === "famjam" ? t.stickers.tabFamJam : t.stickers.tabFamily}
                </button>
              ))}
              <button type="button" onClick={() => setTray(null)} aria-label={t.stickers.cancel} className="ml-auto flex h-10 w-10 items-center justify-center rounded-full">
                <CloseIcon size={20} />
              </button>
            </div>
            {tray === "famjam" ? (
              <ul className="grid grid-cols-4 gap-1 sm:grid-cols-5">
                {STICKER_IDS.map((id) => (
                  <li key={id}>
                    <button type="button" onClick={() => sendSticker({ sticker: `fj:${id}` })} className="block w-full rounded-2xl p-1 active:bg-peach">
                      <FamSticker id={id} size={76} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                <li>
                  <button
                    type="button"
                    onClick={() => setMaking(true)}
                    className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[#E8A57E] bg-peach text-center text-[12px] font-extrabold leading-tight text-ember"
                  >
                    <PlusIcon />
                    {t.stickers.make}
                  </button>
                </li>
                {stickers.map((s) => (
                  <li key={s.id} className="relative">
                    <button type="button" onClick={() => sendSticker({ sticker: `custom:${s.id}`, media_path: s.path })} className="block w-full rounded-2xl p-1 active:bg-peach">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {s.url && <img src={s.url} alt={s.label ?? t.stickers.open} className="aspect-square w-full" />}
                    </button>
                    {(s.created_by === me.id || isFamilyAdmin) && (
                      <button
                        type="button"
                        onClick={() => removeSticker(s.id)}
                        aria-label={t.stickers.deleteSticker}
                        className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-lid/80 text-white"
                      >
                        <CloseIcon size={14} />
                      </button>
                    )}
                  </li>
                ))}
                {stickers.length === 0 && <li className="col-span-3 self-center text-[14px] text-muted">{t.stickers.emptyFamily}</li>}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={send} className="flex items-end gap-1.5 px-2 py-2.5">
          <button
            type="button"
            onClick={() => setTray(tray ? null : "famjam")}
            aria-label={t.stickers.open}
            aria-expanded={Boolean(tray)}
            className={`flex h-12 w-11 shrink-0 items-center justify-center rounded-full ${tray ? "text-ember" : "text-muted"}`}
          >
            <SmileIcon />
          </button>
          <input ref={photoRef} id="chat-photo" type="file" accept="image/*" className="sr-only" onChange={(e) => sendPhoto(e.target.files)} />
          <label htmlFor="chat-photo" aria-label={t.stickers.photo} className="flex h-12 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted">
            <CameraIcon size={24} />
          </label>
          <label htmlFor="msg" className="sr-only">
            {t.chat.label}
          </label>
          <textarea
            id="msg"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setTray(null)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            rows={1}
            maxLength={4000}
            placeholder={t.chat.label}
            className="max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-3xl border-[1.5px] border-line bg-cream px-4 py-2.5 text-[17px] focus:border-ember focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label={t.chat.send}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ember text-white disabled:opacity-50"
          >
            <SendIcon />
          </button>
        </form>
      </div>

      {making && (
        <StickerMaker
          familyId={familyId}
          onClose={() => setMaking(false)}
          onDone={(s) => {
            setStickers((cur) => [s, ...cur]);
            setMaking(false);
            setTray("family");
          }}
        />
      )}
    </main>
  );
}
