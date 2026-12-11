"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LangProvider";
import { btnPrimary, btnSecondary } from "@/components/ui";
import type { Prefs } from "@/lib/push-types";
import {
  removePushSubscription,
  saveNotificationPrefs,
  savePushSubscription,
  sendTestNotification,
} from "../notify-actions";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const KINDS = ["joins", "posts", "chat", "comments", "hearts", "games"] as const;

type State = "loading" | "unsupported" | "ios-install" | "ask" | "denied" | "on";

function base64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function isIOS() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export async function getRegistration() {
  return (await navigator.serviceWorker.getRegistration("/")) ?? (await navigator.serviceWorker.register("/sw.js"));
}

export function NotificationSettings({ initialPrefs }: { initialPrefs: Prefs }) {
  const t = useT();
  const s = t.notifSettings;
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(initialPrefs);
  const firstSave = useRef(true);

  useEffect(() => {
    (async () => {
      if (isIOS() && !isStandalone()) return setState("ios-install");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setState("unsupported");
      }
      if (Notification.permission === "denied") return setState("denied");
      if (Notification.permission === "granted") {
        const sub = await (await getRegistration()).pushManager.getSubscription();
        if (sub) return setState("on");
      }
      setState("ask");
    })().catch(() => setState("unsupported"));
  }, []);

  // Save settings shortly after each change.
  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    const id = setTimeout(async () => {
      const res = await saveNotificationPrefs(prefs);
      setNote(res.ok ? s.saved : s.failed);
      setTimeout(() => setNote(null), 2000);
    }, 400);
    return () => clearTimeout(id);
  }, [prefs, s.saved, s.failed]);

  async function turnOn() {
    setBusy(true);
    setNote(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "ask");
        return;
      }
      const reg = await getRegistration();
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ToBytes(VAPID) }));
      const res = await savePushSubscription(sub.toJSON());
      setState(res.ok ? "on" : "ask");
      if (!res.ok) setNote(s.failed);
    } catch {
      setNote(s.failed);
    } finally {
      setBusy(false);
    }
  }

  async function turnOffHere() {
    setBusy(true);
    try {
      const sub = await (await getRegistration()).pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("ask");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    const res = await sendTestNotification();
    setNote(res.ok ? s.testSent : s.failed);
  }

  const hourLabel = (h: number) =>
    new Date(Date.UTC(2026, 0, 1, h)).toLocaleTimeString(t.locale, { hour: "numeric", timeZone: "UTC" });

  if (!VAPID) return <p className="text-muted">{s.notReady}</p>;

  return (
    <div className="flex flex-col gap-4">
      {state === "loading" && <p className="text-muted">…</p>}

      {state === "unsupported" && <p className="text-muted">{s.unsupported}</p>}

      {state === "ios-install" && (
        <div className="flex flex-col gap-2 rounded-2xl bg-peach p-4">
          <p className="font-extrabold">{s.iosTitle}</p>
          <p className="text-[15px]">{s.iosIntro}</p>
          <ol className="flex flex-col gap-2">
            {s.iosSteps.map((step, i) => (
              <li key={i} className="flex gap-3 text-[16px]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ember text-[14px] font-extrabold text-white">
                  {i + 1}
                </span>
                <span>
                  {step}
                  {i === 0 && <ShareGlyph />}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {state === "ask" && (
        <>
          <p className="text-muted">{s.why}</p>
          <button type="button" onClick={turnOn} disabled={busy} className={`${btnPrimary} disabled:opacity-60`}>
            {busy ? s.turningOn : s.turnOn}
          </button>
        </>
      )}

      {state === "denied" && <p className="rounded-2xl bg-peach p-4 text-[15px]">{s.denied}</p>}

      {state === "on" && (
        <>
          <p className="font-bold text-online">{s.on}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={test} className={`${btnSecondary} flex-1`}>
              {s.test}
            </button>
            <button type="button" onClick={turnOffHere} disabled={busy} className="min-h-12 px-2 font-bold text-muted underline underline-offset-4">
              {s.stopHere}
            </button>
          </div>
        </>
      )}

      {state === "on" && (
        <>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-extrabold uppercase tracking-wider text-muted">{s.when}</legend>
            {(["always", "hours", "off"] as const).map((m) => (
              <label key={m} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] px-4 ${prefs.mode === m ? "border-ember bg-peach" : "border-line bg-white"}`}>
                <input type="radio" name="mode" value={m} checked={prefs.mode === m} onChange={() => setPrefs({ ...prefs, mode: m })} className="h-5 w-5 accent-[#C2410C]" />
                <span className="font-bold">{s.modes[m]}</span>
              </label>
            ))}
            {prefs.mode === "hours" && (
              <div className="flex flex-col gap-2 rounded-2xl bg-cream p-3">
                <div className="flex items-center gap-2">
                  <label className="flex flex-1 flex-col gap-1 text-[14px] font-extrabold">
                    {s.from}
                    <select value={prefs.start_hour} onChange={(e) => setPrefs({ ...prefs, start_hour: Number(e.target.value) })} className="min-h-12 rounded-2xl border-[1.5px] border-line bg-white px-3 text-[17px]">
                      {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
                    </select>
                  </label>
                  <label className="flex flex-1 flex-col gap-1 text-[14px] font-extrabold">
                    {s.to}
                    <select value={prefs.end_hour} onChange={(e) => setPrefs({ ...prefs, end_hour: Number(e.target.value) })} className="min-h-12 rounded-2xl border-[1.5px] border-line bg-white px-3 text-[17px]">
                      {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
                    </select>
                  </label>
                </div>
                <p className="text-[14px] text-muted">{s.heldNote}</p>
              </div>
            )}
          </fieldset>

          {prefs.mode !== "off" && (
            <fieldset className="flex flex-col">
              <legend className="mb-2 text-[13px] font-extrabold uppercase tracking-wider text-muted">{s.types}</legend>
              {KINDS.map((k) => (
                <label key={k} className="flex min-h-12 cursor-pointer items-center justify-between gap-3 border-t border-[#F8E8DC] py-1 first:border-t-0">
                  <span className="text-[16px] font-bold">{s.typeLabels[k]}</span>
                  <input type="checkbox" role="switch" checked={prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} className="h-6 w-6 accent-[#C2410C]" />
                </label>
              ))}
            </fieldset>
          )}
        </>
      )}

      {note && (
        <p role="status" className="text-[15px] font-bold text-muted">
          {note}
        </p>
      )}
    </div>
  );
}

function ShareGlyph() {
  return (
    <svg className="ml-1 inline-block align-[-3px]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#007AFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8" />
    </svg>
  );
}
