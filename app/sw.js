/* Task24's service worker: keeps the app itself on the device so it opens without a connection, and answers notification buttons.
   `tools/offline.ts` fills in the two constants at build time. The to-dos are never here: they live in IndexedDB. */
const VERSION = "c998199d9b35", FILES = ["./","./assets/index-B4V20-7T.css","./assets/index-BncCs8ls.js","./fonts/Poppins-Bold.ttf","./fonts/Poppins-Medium.ttf","./fonts/Poppins-OFL.txt","./fonts/Poppins-Regular.ttf","./fonts/Poppins-SemiBold.ttf","./icons/badge-96.png","./icons/icon-180.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-64.png","./icons/maskable-192.png","./icons/maskable-512.png","./manifest.webmanifest"];
const CACHE = "task24-" + VERSION, here = (p) => new URL(p, self.registration.scope).href;

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(here(f), { cache: "reload" }))))));
// The version before this one stays until the next update: a page it served may still be asking for its files.
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith("task24-") && k !== CACHE).slice(0, -1).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => { if (e.data === "update") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== "GET" || !url.href.startsWith(self.registration.scope)) return;
  const page = r.mode === "navigate";
  if (page && url.pathname !== new URL(self.registration.scope).pathname && !url.pathname.endsWith("/index.html")) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(page ? here("./") : r, { ignoreSearch: page })).then((hit) => hit ?? (page ? undefined : caches.match(r))).then((hit) => hit ?? fetch(r)));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const todo = e.notification.data?.todo ?? null, act = e.action || "open";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (all) => {
    const open = all.find((c) => c.url.startsWith(self.registration.scope));
    if (open) { open.postMessage({ act, todo }); if (act === "open") await open.focus().catch(() => {}); return; }
    await self.clients.openWindow(here("./") + (todo ? `?act=${act}&todo=${encodeURIComponent(todo)}` : ""));
  }));
});
