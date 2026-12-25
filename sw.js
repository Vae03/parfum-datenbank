// Offline-Betrieb. Eigene Dateien: erst Netz, bei schlechter Verbindung der gespeicherte Stand.
// Bilder: gespeichert, damit die Sammlung sofort da ist. Sync, Wetter und Vorschläge nie aus dem Speicher.
const SHELL = "shell-v1", IMG = "img-v1", MAX_IMG = 500;
const FILES = ["/", "/styles.css", "/perfumes.js", "/app.js", "/core.js", "/engine.js", "/add.js", "/collection.js", "/detail.js", "/discover.js", "/today.js", "/profile.js", "/recap.js", "/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png",
  "/fonts/inter-latin-400-normal.woff2", "/fonts/inter-latin-500-normal.woff2", "/fonts/inter-latin-600-normal.woff2", "/impressum", "/datenschutz", "/legal.js", "/analytics.js"];

self.addEventListener("install", e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

async function image(req) {
  const c = await caches.open(IMG), hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) { await c.put(req, r.clone()); const keys = await c.keys(); if (keys.length > MAX_IMG) await Promise.all(keys.slice(0, keys.length - MAX_IMG).map(k => c.delete(k))); }
  return r;
}
// Startseite und Module müssen zusammenpassen. Kommt die Startseite aus dem Speicher (langsames Netz),
// lädt dieses Fenster auch alles andere von dort, und der gespeicherte Satz bleibt unverändert.
const frozen = new Set();
async function start(req, client, wait) {
  const c = await caches.open(SHELL), key = new URL(req.url).pathname, saved = async () => (await c.match(key)) || c.match("/");
  let late = false;
  const net = fetch(req).then(r => { if (!late && r.ok && !r.redirected) wait(c.put(key, r.clone())); return r; });
  const slow = new Promise(ok => setTimeout(ok, 2500)).then(() => c.match(key)).then(hit => { if (!hit) return net; late = true; if (client) frozen.add(client); return hit; });
  try { return await Promise.race([net, slow]); } catch { late = true; if (client) frozen.add(client); return (await saved()) || Response.error(); }
}
async function part(req, client, wait) {
  const c = await caches.open(SHELL);
  if (frozen.has(client)) return (await c.match(req)) || fetch(req);
  try { const r = await fetch(req); if (r.ok && !r.redirected) wait(c.put(req, r.clone())); return r; } catch { return (await c.match(req)) || Response.error(); }
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/_vercel")) return;
  if (u.pathname === "/api/img") return e.respondWith(image(e.request));
  if (u.pathname.startsWith("/api/")) return;
  const wait = p => e.waitUntil(p.catch(() => {}));
  e.respondWith(e.request.mode === "navigate" ? start(e.request, e.resultingClientId, wait) : part(e.request, e.clientId, wait));
});
