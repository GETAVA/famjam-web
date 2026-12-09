"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { getBrowserClient } from "@/lib/supabase/client";

// Measures time in the app and which screens are used. Records only the screen
// name and timing — never anything people type or share.

const SESSION_KEY = "fj_session";
const IDLE_MS = 30 * 60 * 1000; // a new visit starts after 30 minutes away
const PING_MS = 60 * 1000;

function deviceInfo() {
  const ua = navigator.userAgent;
  const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  const platform = /iPhone|iPad|iPod/.test(ua) || iPadOS ? "ios" : /Android/.test(ua) ? "android" : /Macintosh/.test(ua) ? "mac" : /Windows/.test(ua) ? "windows" : "other";
  const tablet = /iPad/.test(ua) || iPadOS || (/Android/.test(ua) && !/Mobile/.test(ua));
  const mobile = !tablet && /Mobi|iPhone|Android/.test(ua);
  const device = tablet ? "tablet" : mobile ? "mobile" : "desktop";
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return { device, platform, standalone };
}

function currentSession(): string {
  const now = Date.now();
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null") as { id: string; at: number } | null;
    if (saved && now - saved.at < IDLE_MS) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: saved.id, at: now }));
      return saved.id;
    }
    const id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, at: now }));
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

async function ping(newScreen: boolean) {
  const { device, platform, standalone } = deviceInfo();
  await getBrowserClient().rpc("session_ping", {
    p_session: currentSession(),
    p_device: device,
    p_platform: platform,
    p_standalone: standalone,
    p_new_screen: newScreen,
  });
}

/** Report a single action from anywhere in the app (e.g. an invite button tap). */
export function track(name: string, props: Record<string, string | number | boolean> = {}, familyId?: string) {
  void getBrowserClient()
    .rpc("track", { p_name: name, p_props: props, p_family: familyId ?? null })
    .then(() => undefined, () => undefined);
}

export function Tracker({ familyId }: { familyId: string }) {
  const path = usePathname();

  // One screen view per screen.
  useEffect(() => {
    track("screen_view", { screen: path.split("/").slice(0, 3).join("/") || "/" }, familyId);
    void ping(true).catch(() => undefined);
  }, [path, familyId]);

  // Heartbeat while the app is on screen, so we know how long visits last.
  useEffect(() => {
    const beat = () => {
      if (document.visibilityState === "visible") void ping(false).catch(() => undefined);
    };
    const timer = window.setInterval(beat, PING_MS);
    document.addEventListener("visibilitychange", beat);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, []);

  return null;
}
