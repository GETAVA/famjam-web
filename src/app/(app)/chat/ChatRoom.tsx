"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { SendIcon } from "@/components/Icons";
import { getBrowserClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/types";
import type { Dict } from "@/lib/i18n";
import { useT } from "@/components/LangProvider";

type MemberLite = { id: string; name: string; color: string; url: string | null; icon: string | null };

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

export function ChatRoom({
  familyId,
  familyName,
  me,
  members,
  initial,
}: {
  familyId: string;
  familyName: string;
  me: { id: string };
  members: MemberLite[];
  initial: Message[];
}) {
  const t = useT();
  const [messages, setMessages] = useState<Message[]>(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  function add(msg: Message) {
    setMessages((cur) => (cur.some((m) => m.id === msg.id) ? cur : [...cur, msg]));
  }

  // Live updates: new messages from anyone in the family appear right away.
  useEffect(() => {
    const supabase = getBrowserClient();
    const channel = supabase
      .channel(`family-chat-${familyId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `family_id=eq.${familyId}` },
        (payload: { new: Record<string, unknown> }) => add(payload.new as unknown as Message),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [familyId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const { data, error: err } = await getBrowserClient()
      .from("messages")
      .insert({ family_id: familyId, author_id: me.id, body: body.slice(0, 4000) })
      .select("id, family_id, author_id, body, created_at")
      .single();
    setSending(false);
    if (err || !data) {
      setError(t.chat.failed);
      return;
    }
    add(data as Message);
    setText("");
  }

  return (
    <main className="flex min-h-[calc(100dvh-6rem)] flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-white px-5 pb-3 pt-6">
        <h1 className="font-display text-[26px] font-semibold leading-tight">{t.chat.title}</h1>
        <p className="text-[14px] font-semibold text-muted">{t.chat.everyone(familyName)}</p>
      </header>

      <ol className="flex flex-1 flex-col gap-3 px-4 py-4" aria-live="polite">
        {messages.length === 0 && (
          <li className="mt-10 text-center text-muted">{t.chat.empty}</li>
        )}
        {messages.map((m, i) => {
          const mine = m.author_id === me.id;
          const who = byId.get(m.author_id);
          const day = dayLabel(m.created_at, t);
          const showDay = i === 0 || dayLabel(messages[i - 1]!.created_at, t) !== day;
          return (
            <li key={m.id} className="flex flex-col gap-3">
              {showDay && (
                <span className="self-center rounded-xl bg-peach px-3 py-1 text-[13px] font-extrabold text-muted">
                  {day}
                </span>
              )}
              {mine ? (
                <div className="flex max-w-[80%] flex-col items-end gap-1 self-end">
                  <p className="whitespace-pre-wrap break-words rounded-[18px_18px_6px_18px] bg-ember px-4 py-2.5 text-[17px] text-white">
                    {m.body}
                  </p>
                  <span className="text-[13px] text-muted">{clock(m.created_at, t)}</span>
                </div>
              ) : (
                <div className="flex max-w-[85%] items-end gap-2">
                  <Avatar name={who?.name ?? "?"} color={who?.color ?? "#7A4B35"} url={who?.url} icon={who?.icon} size={34} />
                  <div className="min-w-0">
                    <p className="mb-0.5 ml-1 text-[13px] font-extrabold text-muted">
                      {who?.name ?? t.common.formerMember} · {clock(m.created_at, t)}
                    </p>
                    <p className="whitespace-pre-wrap break-words rounded-[18px_18px_18px_6px] bg-white px-4 py-2.5 text-[17px] shadow-[0_1px_4px_rgba(67,20,7,0.06)]">
                      {m.body}
                    </p>
                  </div>
                </div>
              )}
            </li>
          );
        })}
        <div ref={bottomRef} />
      </ol>

      {error && (
        <p role="alert" className="px-4 py-2 font-bold text-ember">
          {error}
        </p>
      )}
      <form
        onSubmit={send}
        className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] flex items-end gap-2 border-t border-line bg-white px-3 py-2.5"
      >
        <label htmlFor="msg" className="sr-only">
          {t.chat.label}
        </label>
        <textarea
          id="msg"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={1}
          maxLength={4000}
          placeholder={t.chat.label}
          className="max-h-32 min-h-12 flex-1 resize-none rounded-3xl border-[1.5px] border-line bg-cream px-4 py-2.5 text-[17px] focus:border-ember focus:outline-none"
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
    </main>
  );
}
