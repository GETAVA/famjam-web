"use client";

import { useEffect } from "react";
import { savePushSubscription } from "@/app/(app)/notify-actions";

/** Registers the notification helper and keeps this phone's subscription up to date. */
export function PushKeeper() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    (async () => {
      const reg = (await navigator.serviceWorker.getRegistration("/")) ?? (await navigator.serviceWorker.register("/sw.js"));
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        const sub = await reg.pushManager.getSubscription();
        if (sub) await savePushSubscription(sub.toJSON());
      }
    })().catch(() => undefined);
  }, []);
  return null;
}
