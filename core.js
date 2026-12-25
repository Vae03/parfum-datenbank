// =====================================================================
//  Gemeinsame Basis: Zustand, Speicher, Sync, Wetter, Dialoge, Symbole
// =====================================================================
import { nk, stampChanges, mergeSync, connectMerge, SEASONS, OCCASIONS } from "./engine.js";

export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const pkey = (b, n) => nk(b) + "|" + nk(n);
export const display = p => p.fake || p.name;
export const num = (x, d = 0) => x.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
export const euro = x => num(x, 2) + "\u00a0€";
export const degC = t => String(Math.round(t)).replace("-", "−") + "\u00a0°C";

// ---------- Speicher ----------
export const store = (() => { try { localStorage.setItem("_t", "1"); localStorage.removeItem("_t"); return localStorage; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => m[k] = String(v), removeItem: k => delete m[k] }; } })();
const read = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
const K = { items: "parfum-db", img: "parfum-img-choice", stamp: "parfum-updated", sync: "parfum-sync", wish: "parfum-wish", del: "parfum-del", v2: "parfum-sync-v2", geo: "parfum-geo", weather: "parfum-weather", occ: "parfum-occ", hide: "parfum-hide" };
// Gespeicherte, abgeglichene und geladene Daten: Zahlen sind danach Zahlen, Listen Listen, Texte Texte
const no = (x, d) => x != null && x !== "" && Number.isFinite(+x) ? +x : d;
const NUM = ["u", "stars", "elo", "duels", "size", "price", "sprays", "empty", "bought", "votes", "rating", "fragranticaId", "added"], LISTS = ["top", "heart", "base", "seasons", "accords"];
function tidy(p) {
  const o = { ...p, id: +p.id };
  for (const k of ["brand", "name"]) o[k] = String(o[k] ?? "");
  for (const k of LISTS) if (o[k] || k !== "accords") o[k] = Array.isArray(o[k]) ? o[k].filter(x => typeof x === "string") : [];
  for (const k of NUM) if (o[k] != null && (o[k] = no(o[k])) === undefined) delete o[k];
  return o;
}
function norm(p) {
  const o = { worn: 0, lastWorn: null, fake: "", ...tidy(p) };
  o.worn = Math.max(0, no(o.worn, 0)); o.lastWorn = no(o.lastWorn, null); o.fake = String(o.fake ?? "");
  if (o.log) { o.log = (Array.isArray(o.log) ? o.log : []).filter(e => no(e?.t)).map(e => ({ t: +e.t, ...(OCCASIONS[e.o] && { o: e.o }), ...(no(e.c) !== undefined && { c: +e.c }), ...(no(e.v) !== undefined && { v: +e.v }) })); if (!o.log.length) delete o.log; }
  if (o.fill) { const pct = no(o.fill.pct), worn = no(o.fill.worn); if (pct === undefined || worn === undefined) delete o.fill; else o.fill = { pct, worn }; }
  return o;
}
const valid = l => (Array.isArray(l) ? l : []).filter(p => p && no(p.id));
export const cleanItems = l => valid(l).map(norm), cleanWish = l => valid(l).map(tidy);

export const S = {
  items: cleanItems(read(K.items, [])), wish: cleanWish(read(K.wish, [])), imgChoice: read(K.img, {}), del: read(K.del, {}).i || {}, wdel: read(K.del, {}).w || {},
  hide: read(K.hide, []), occ: store.getItem(K.occ) || "alltag", syncCode: store.getItem(K.sync) || "", stamp: +store.getItem(K.stamp) || 0,
};
let base = JSON.stringify(S.items), wbase = JSON.stringify(S.wish);
const listeners = [];
export const onChange = fn => listeners.push(fn);
export const changed = () => listeners.forEach(fn => fn());

function persist() {
  base = JSON.stringify(S.items); wbase = JSON.stringify(S.wish);
  try {
    store.setItem(K.items, base); store.setItem(K.wish, wbase); store.setItem(K.img, JSON.stringify(S.imgChoice));
    store.setItem(K.del, JSON.stringify({ i: S.del, w: S.wdel })); store.setItem(K.stamp, S.stamp);
  } catch { toast("Speicher voll. Sichere deine Sammlung in den Einstellungen als Datei."); }
}
export function save() {
  S.stamp = Date.now();
  stampChanges(base, S.items, S.del, S.stamp); stampChanges(wbase, S.wish, S.wdel, S.stamp);
  persist(); changed(); pushSoon();
  navigator.storage?.persist?.().catch(() => {});      // bittet den Browser, die Daten nicht aufzuräumen
}
export const setOcc = o => { S.occ = o; store.setItem(K.occ, o); };
export const hideId = id => { S.hide = [...S.hide, id].slice(-500); store.setItem(K.hide, JSON.stringify(S.hide)); };

// ---------- Netz: verständliche Meldung statt „Load failed“ ----------
export const net = (url, opt) => fetch(url, opt).catch(() => { throw new Error(navigator.onLine === false ? "Du bist offline" : "Server nicht erreichbar"); });
export const motion = () => matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth";

// ---------- Sync ----------
let pushT = null, running = null;
const setDot = s => document.querySelectorAll(".sync-dot").forEach(d => d.className = "dot sync-dot " + (s || ""));
async function api(method, code, body) {
  const r = await net("/api/collection", { method, headers: { "x-sync-code": code, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Sync nicht verfügbar");
  return d;
}
const content = d => JSON.stringify([[...d.items].sort((a, b) => a.id - b.id), d.wish || [], d.imgChoice || {}, d.del || {}, d.wdel || {}]);
async function cycle(code, connect) {
  const remote = await api("GET", code);
  const local = { items: S.items, wish: S.wish, imgChoice: S.imgChoice, del: S.del, wdel: S.wdel, updatedAt: S.stamp };
  let m = local;
  if (connect) m = connectMerge(local, remote);
  else if (remote.updatedAt) {
    // Stände aus der Zeit vor der Zusammenführung: wie früher gewinnt der neuere ganz
    const old = remote.v !== 2 || !store.getItem(K.v2);
    m = !old ? mergeSync(local, remote) : remote.updatedAt > S.stamp ? { ...local, ...remote, wish: remote.wish?.length ? remote.wish : local.wish, del: remote.del || {}, wdel: remote.wdel || {} } : local;
  }
  if (content(m) !== content(local)) {
    Object.assign(S, { items: cleanItems(m.items), wish: cleanWish(m.wish), imgChoice: m.imgChoice || {}, del: m.del || {}, wdel: m.wdel || {}, stamp: Math.max(S.stamp, remote.updatedAt || 0) });
    persist(); changed();
  }
  if (remote.v !== 2 || content(m) !== content(remote)) await api("PUT", code, { v: 2, items: S.items, wish: S.wish, imgChoice: S.imgChoice, del: S.del, wdel: S.wdel });
  store.setItem(K.v2, "1");
}
export async function syncNow({ code = S.syncCode, connect = false } = {}) {
  if (!code) return;
  while (running) await running.catch(() => {});
  running = cycle(code, connect);
  try { await running; setDot("on"); } catch (e) { setDot("err"); throw e; } finally { running = null; }
}
function pushSoon() { if (!S.syncCode) return; clearTimeout(pushT); pushT = setTimeout(() => syncNow().catch(() => {}), 600); }
export async function connectSync(code) { await syncNow({ code, connect: true }); S.syncCode = code; store.setItem(K.sync, code); }
export function disconnectSync() { S.syncCode = ""; store.removeItem(K.sync); store.removeItem(K.v2); clearTimeout(pushT); setDot(""); }
export const deleteOnline = code => api("DELETE", code);
let lastPull = Date.now();
const resume = () => { if (!document.hidden && S.syncCode && Date.now() - lastPull > 15e3) { lastPull = Date.now(); syncNow().catch(() => {}); } };
document.addEventListener("visibilitychange", resume); addEventListener("online", () => { lastPull = 0; resume(); });

// ---------- Wetter (freiwillig) ----------
export const W = { geo: read(K.geo, null), data: read(K.weather, null) };
const WMO = c => c === 0 ? ["klar", "sun"] : c <= 2 ? ["leicht bewölkt", "partly"] : c === 3 ? ["bedeckt", "cloud"] : c <= 48 ? ["neblig", "fog"] : c <= 67 ? ["Regen", "rain"] : c <= 77 ? ["Schnee", "snow"] : c <= 82 ? ["Schauer", "rain"] : c <= 86 ? ["Schnee", "snow"] : ["Gewitter", "storm"];
/** Bis 14 Uhr zählt der Tageshöchstwert, danach die aktuelle Temperatur */
export function weatherNow(now = new Date()) {
  const d = W.geo && W.data; if (!d || now - d.t > 3 * 36e5) return null;
  const [label, icon] = WMO(d.code ?? 3), early = now.getHours() < 14 && d.max != null;
  return { temp: early ? Math.max(d.max, d.temp) : d.temp, label, icon, prefix: early ? "Heute bis" : "Jetzt" };
}
export async function loadWeather(force) {
  if (!W.geo || (!force && W.data && Date.now() - W.data.t < 30 * 6e4)) return;
  const r = await net("/api/weather", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(W.geo) });
  if (!r.ok) throw new Error("Wetter gerade nicht verfügbar");
  W.data = { ...await r.json(), t: Date.now() }; store.setItem(K.weather, JSON.stringify(W.data)); changed();
}
export async function enableWeather() {
  if (!navigator.geolocation) throw new Error("Dein Browser gibt keinen Standort frei");
  const pos = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, e => no(new Error(e.code === 1 ? "Standort nicht erlaubt. Gib ihn in den Einstellungen deines Geräts frei." : "Standort nicht gefunden")), { maximumAge: 36e5, timeout: 12e3 }));
  const r = x => Math.round(x * 10) / 10;                // rund 10 km genau, mehr braucht es nicht
  W.geo = { lat: r(pos.coords.latitude), lon: r(pos.coords.longitude) }; store.setItem(K.geo, JSON.stringify(W.geo));
  await loadWeather(true);
}
export function disableWeather() { W.geo = W.data = null; store.removeItem(K.geo); store.removeItem(K.weather); changed(); }

// ---------- Bilder ----------
const bing = q => "https://tse1.mm.bing.net/th?q=" + encodeURIComponent(q) + "&w=400&h=500&c=7&rs=1";
export const bingCandidates = (b, n) => [`"${n}" ${b} eau de parfum`, `${b} ${n} perfume bottle`, `${b} ${n} fragrantica`, `${b} ${n} parfum flakon`, `${b} ${n} 100ml`, `${n} ${b} cologne`].map(bing);
// Bilder von Drittanbietern laufen über den eigenen Server (/api/img) – Datenschutz
const PROXY_HOSTS = /^https:\/\/(fimgs\.net|tse\d\.mm\.bing\.net)\//;
// ' muss kodiert sein, sonst endet url('…') bei Namen wie Terre d'Hermès zu früh
export const px = u => (u && PROXY_HOSTS.test(u) ? "/api/img?u=" + encodeURIComponent(u) : (u || "")).replace(/'/g, "%27");
export const fimg = id => `https://fimgs.net/mdimg/perfume/375x500.${id}.jpg`;
export const imgFor = (b, n, f) => S.imgChoice[pkey(b, n)] || f || bingCandidates(b, n)[0];
export const bg = u => `background-image:url('${esc(px(u))}')`;
export const imgOf = p => p.img || p.image || (p.fragranticaId ? fimg(p.fragranticaId) : imgFor(p.brand, p.name));
/** Farbfläche aus den drei prägenden Duftrichtungen */
export const aura = c => `--a1:${c[0]};--a2:${c[1]};--a3:${c[2]}`;

// ---------- Texte ----------
export const ago = d => {
  if (!d) return "noch nie";
  const days = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(d).setHours(12, 0, 0, 0)) / 864e5);
  return days <= 0 ? "heute" : days === 1 ? "gestern" : days < 30 ? `vor ${days} Tagen` : new Date(d).toLocaleDateString("de-DE");
};
export function describe(d) {
  const who = { m: "Herrenduft", w: "Damenduft", u: "Unisex-Duft" }[d.gender] || "Duft", parts = [`${who}${d.year ? ` aus dem Jahr ${d.year}` : ""}`];
  if (d.perfumer) parts.push(`kreiert von ${d.perfumer}`);
  if (d.votes) parts.push(`auf Fragrantica mit ${d.rating.toFixed(2).replace(".", ",")} von 5 bewertet (${num(d.votes)} Stimmen)`);
  return parts.join(", ") + ".";
}
export const pyramid = p => [["Kopf", p.top], ["Herz", p.heart], ["Basis", p.base]].map(([k, v]) => `<div><span>${k}</span>${esc((v || []).join(", ")) || "–"}</div>`).join("");

// ---------- Symbole (ein Satz, 24er-Raster) ----------
const svg = (d, cls = "") => `<svg viewBox="0 0 24 24" aria-hidden="true"${cls ? ` class="${cls}"` : ""}>${d}</svg>`;
const CLOUD = '<path d="M7 17.5h9.8a3.9 3.9 0 0 0 .5-7.7A5.8 5.8 0 0 0 6.2 11 3.3 3.3 0 0 0 7 17.5z"/>', HIGH = '<path d="M7 14h9.8a3.9 3.9 0 0 0 .5-7.7A5.8 5.8 0 0 0 6.2 7.5 3.3 3.3 0 0 0 7 14z"/>';
export const I = {
  plus: svg('<path d="M12 5v14M5 12h14"/>'), minus: svg('<path d="M5 12h14"/>'), close: svg('<path d="M6 6l12 12M18 6 6 18"/>'), check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  empty: svg('<path d="M9 3h6v3H9zM7 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><path d="M5 17h14" stroke-dasharray="2 2"/>'),
  refill: svg('<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/>'), pen: svg('<path d="M4 20h4L19 9l-4-4L4 16v4z"/>'), next: svg('<path d="m9 5 7 7-7 7"/>'), prev: svg('<path d="m15 5-7 7 7 7"/>'),
  mark: svg('<path d="M7 4h10v16l-5-4-5 4z"/>'), star: svg('<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>'), share: svg('<path d="M12 15V4M8 7.5l4-4 4 4M6 11v8h12v-8"/>'),
  duel: svg('<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>'), layers: svg('<path d="m12 4 8 4.5-8 4.5-8-4.5zM4 13l8 4.5 8-4.5"/>'), trophy: svg('<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 14v4M8.5 20h7"/>'),
  calendar: svg('<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'), geo: svg('<path d="M20 4 4 11l7 2 2 7z"/>'), gift: svg('<path d="M5 11h14v9H5zM4 7.5h16V11H4zM12 7.5V20M12 7.5S11 4 8.7 4a1.8 1.8 0 0 0 0 3.5zM12 7.5S13 4 15.3 4a1.8 1.8 0 0 1 0 3.5z"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>'), moon: svg('<path d="M20 14A8.5 8.5 0 1 1 10 4a6.6 6.6 0 0 0 10 10z"/>'),
  blossom: svg('<circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="6.7" r="2.9"/><circle cx="17" cy="10.4" r="2.9"/><circle cx="15.1" cy="16.3" r="2.9"/><circle cx="8.9" cy="16.3" r="2.9"/><circle cx="7" cy="10.4" r="2.9"/>'),
  leaf: svg('<path d="M5 19c9 1.5 15-4 14-14C9 4.5 3.5 10 5 19zM5 19l8.5-8.5"/>'), flake: svg('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>'), any: svg('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4v16"/>'),
  cloud: svg(CLOUD), partly: svg('<path d="M8.5 6.5A3.5 3.5 0 0 1 14.8 7M10 2v1M4.5 5l.8.8M3 10h1.2"/>' + '<path d="M9 19h8a3.4 3.4 0 0 0 .4-6.8A5 5 0 0 0 7.9 13 3 3 0 0 0 9 19z"/>'), rain: svg(HIGH + '<path d="M8.5 17l-1 3M12.5 17l-1 3M16.5 17l-1 3"/>'), snow: svg(HIGH + '<path d="M8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01" stroke-width="2.6"/>'),
  fog: svg('<path d="M5 8h14M3.5 12h17M6 16h12"/>'), storm: svg(HIGH + '<path d="m12.5 15-2.5 3.5h3.5L11 22"/>'),
};
export const SEASON_ICON = { "Frühling": I.blossom, "Sommer": I.sun, "Herbst": I.leaf, "Winter": I.flake, "Ganzjährig": I.any };
export const seasonTags = list => (list || []).map(s => `<span class="tag">${SEASON_ICON[s] || ""}${esc(s)}</span>`).join("");
export const seasonDots = list => `<div class="seasons" role="img" aria-label="${esc((list || []).join(", "))}">${(list || []).filter(s => SEASONS.includes(s)).map(s => SEASON_ICON[s]).join("")}</div>`;

// ---------- Hinweise ----------
let toastT;
export function toast(text, action) {
  const t = $("toast"); t.textContent = text; t.classList.toggle("has-action", !!action);
  if (action) { const b = document.createElement("button"); b.textContent = action.label; b.onclick = () => { clearTimeout(toastT); t.classList.remove("show"); action.run(); }; t.append(b); }
  t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), action ? 5000 : text.length > 40 ? 4500 : 2400);
}

// ---------- Dialoge ----------
let lastFocus = null; const closing = new Map(), onClose = {};
export const isOpen = id => $(id).classList.contains("show") && !closing.has(id);
const anyOpen = () => [...document.querySelectorAll(".overlay.show")].filter(o => !closing.has(o.id));
export function openOv(id, whenClosed) {
  const o = $(id), again = closing.get(id);
  if (again) { clearTimeout(again); closing.delete(id); o.classList.remove("closing"); }
  if (!anyOpen().length) { lastFocus = document.activeElement; document.body.style.paddingRight = innerWidth - document.documentElement.clientWidth + "px"; }
  const box = o.firstElementChild; box.style.transform = box.style.transition = "";
  onClose[id] = whenClosed; o.classList.add("show"); document.body.style.overflow = "hidden";
}
export function closeOv(id) {
  const o = $(id); if (!isOpen(id)) return;
  o.classList.add("closing");
  closing.set(id, setTimeout(() => { closing.delete(id); o.classList.remove("show", "closing"); const b = o.firstElementChild; b.style.transform = b.style.transition = ""; }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 220));
  if (!anyOpen().length) { document.body.style.overflow = document.body.style.paddingRight = ""; if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true }); }
  onClose[id]?.(); onClose[id] = null;
}
export const closeTop = () => { const o = anyOpen().pop(); if (o) closeOv(o.id); return !!o; };
/** Allgemeines Blatt für alles, was kein eigenes Markup braucht */
export function openSheet(title, html, { wide = false, whenClosed } = {}) {
  $("gTitle").textContent = title; $("gBody").innerHTML = html; $("gSheet").classList.toggle("roomy", wide);
  if (!isOpen("genericOverlay")) { openOv("genericOverlay", whenClosed); $("gSheet").scrollTop = 0; $("gSheet").focus({ preventScroll: true }); }
}
document.querySelectorAll(".overlay").forEach(o => {
  o.addEventListener("mousedown", e => { if (e.target === o) closeOv(o.id); });
  // Blatt nach unten wischen schließt es (Touch, schmale Ansicht)
  let y0 = null, x0 = 0, dy = 0, t0 = 0, box;
  const reset = () => { if (box && dy) { box.style.transition = "transform .3s cubic-bezier(.32,.72,0,1)"; box.style.transform = ""; } y0 = null; dy = 0; };
  o.addEventListener("touchstart", e => {
    box = o.firstElementChild; y0 = null; dy = 0;
    if (!matchMedia("(max-width:760px)").matches || e.touches.length > 1 || e.target === o || e.target.closest("input, select, textarea, .hscroll")) return;
    for (let n = e.target; n && n !== o; n = n.parentElement) if (n.scrollTop > 0) return;
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = e.timeStamp;
  }, { passive: true });
  o.addEventListener("touchmove", e => {
    if (y0 == null) return;
    const y = e.touches[0].clientY - y0, x = e.touches[0].clientX - x0;
    if (!dy && (y < 6 || Math.abs(x) > y)) { if (y < -4 || Math.abs(x) > 8) y0 = null; return; }
    dy = Math.max(1, y); if (e.cancelable) e.preventDefault(); box.style.transition = "none"; box.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  o.addEventListener("touchend", e => { if (y0 != null && (dy > 120 || (dy > 40 && dy / (e.timeStamp - t0) > .6))) { y0 = null; box.style.transition = "transform .22s ease-in"; box.style.transform = "translateY(100%)"; closeOv(o.id); } else reset(); });
  o.addEventListener("touchcancel", reset);
});
// Bildschirmtastatur: Blätter rutschen darüber statt darunter
const vv = window.visualViewport;
if (vv) vv.addEventListener("resize", () => document.documentElement.style.setProperty("--kb", Math.max(0, Math.round(innerHeight - vv.height)) + "px"));

// ---------- Aktionen: <… data-do="name" data-id="…"> ----------
const actions = {};
export const act = map => Object.assign(actions, map);
document.addEventListener("click", e => { const el = e.target.closest("[data-do]"); if (!el || el.disabled) return; const fn = actions[el.dataset.do]; if (fn) { if (el.tagName === "A") e.preventDefault(); fn(el.dataset, el, e); } });
