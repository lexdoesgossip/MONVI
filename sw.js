// Monvi (PWA): funciona sin internet después de abrirla una vez con conexión.
// Archivos propios: primero la red (siempre la versión nueva); si no hay internet, el caché.
// Modelo, MediaPipe y fuentes (versiones fijas): primero el caché.
const V = "monvi-v3";
const CDN = ["cdn.jsdelivr.net", "storage.googleapis.com", "fonts.googleapis.com", "fonts.gstatic.com"];
const NUCLEO = ["./", "index.html", "css/style.css", "js/app.js", "js/frases.js", "senas.json", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => Promise.all(NUCLEO.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.endsWith(".mp4")) return;
  const externo = CDN.includes(u.hostname);
  if (!externo && u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V);
    if (externo) {
      const g = await c.match(e.request);
      if (g) return g;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }
    try {
      const r = await fetch(e.request, { cache: "no-cache" });
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (err) {
      const g = (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" && (await c.match("index.html")));
      if (g) return g;
      throw err;
    }
  })());
});