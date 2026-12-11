// FamJam service worker: shows notifications and opens the right screen when one is tapped.
/* eslint-disable no-restricted-globals */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "FamJam", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(show(data));
});

async function show(data) {
  const title = data.title || "FamJam";
  let body = data.body || "";
  let count = 1;
  // Several chat messages in a row become one banner: "4 new messages in La Familia".
  if (data.tag && data.group) {
    const existing = await self.registration.getNotifications({ tag: data.tag });
    if (existing.length) {
      count = ((existing[0].data && existing[0].data.count) || 1) + 1;
      body = data.group.replace("{n}", String(count));
    }
  }
  return self.registration.showNotification(title, {
    body,
    tag: data.tag,
    renotify: Boolean(data.tag),
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    data: { url: data.url || "/home", count },
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/home", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of windows) {
        if (new URL(w.url).origin === self.location.origin && "focus" in w) {
          await w.focus();
          if ("navigate" in w) await w.navigate(url);
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
