// NoirFlix — Service Worker pour notifications push
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_) {
    data = { title: "NoirFlix", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "NoirFlix";
  const options = {
    body: data.body || "",
    icon: data.icon || "/favicon.svg",
    badge: "/favicon.svg",
    data: { link: data.link || "/", kind: data.kind || "info" },
    tag: data.tag || data.kind || "noirflix",
    renotify: true,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || "/";
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of all) {
        if ("focus" in client) {
          try {
            await client.focus();
            if ("navigate" in client) await client.navigate(link);
            return;
          } catch (_) {}
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(link);
    })(),
  );
});
