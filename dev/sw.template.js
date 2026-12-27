// Keeps the app itself on the phone, so it opens with no internet. It never sees the journal.
const V = "tj-__V__", FILES = __FILES__;
self.addEventListener("install", (e) => e.waitUntil((async () => { const c = await caches.open(V); for (let i = 0; i < FILES.length; i += 20) await c.addAll(FILES.slice(i, i + 20).map((u) => new Request(u, { cache: "reload" }))); await self.skipWaiting(); })()));
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("tj-") && k !== V) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => (await caches.open(V).then((c) => c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true }))) || fetch(e.request))());
});
