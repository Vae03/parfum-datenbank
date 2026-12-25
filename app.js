// =====================================================================
//  Duftarchiv: Start, Bereiche, Einstellungen, Sync-Dialog
// =====================================================================
import { $, S, W, act, changed, cleanItems, cleanWish, closeOv, closeTop, connectSync, deleteOnline, disableWeather, disconnectSync, enableWeather, loadWeather, motion, onChange, openOv, openSheet, save, store, syncNow, toast } from "./core.js";
import { renderCollection } from "./collection.js";
import { renderDiscover } from "./discover.js";
import { renderToday } from "./today.js";
import { renderProfile } from "./profile.js";
import { openAdd } from "./add.js";

// ---------- Bereiche ----------
const VIEWS = { heute: renderToday, sammlung: renderCollection, entdecken: renderDiscover, profil: renderProfile }, scroll = {};
let tab = null;
export function go(name) {
  if (!VIEWS[name]) name = "heute";
  if (name === tab) { scrollTo({ top: 0, behavior: motion() }); return; }
  if (tab) scroll[tab] = scrollY;
  tab = name; history.replaceState(null, "", name === "heute" ? "/" : "#" + name);
  document.querySelectorAll(".view").forEach(v => v.hidden = v.id !== "v-" + name);
  document.querySelectorAll(".tabs button").forEach(b => b.dataset.tab === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  $("barTitle").textContent = $("v-" + name).dataset.title;
  VIEWS[name](); scrollTo(0, scroll[name] || 0); edge();
}
const edge = () => $("bar").classList.toggle("scrolled", scrollY > 44);
addEventListener("scroll", edge, { passive: true });
onChange(() => VIEWS[tab]?.());
act({ tab: d => go(d.tab) });

// ---------- Darstellung: Standard ist die Systemeinstellung ----------
const THEME_KEY = "parfum-theme", theme = () => document.documentElement.dataset.theme || "auto";
function setTheme(t) { if (t === "auto") { delete document.documentElement.dataset.theme; store.removeItem(THEME_KEY); } else { document.documentElement.dataset.theme = t; store.setItem(THEME_KEY, t); } }

// ---------- Einstellungen ----------
function settings() {
  openSheet("Einstellungen", `
    <h3>Geräte</h3><div class="cells"><button class="cell-btn" data-do="sync"><span><b>Geräte verbinden</b><small>${S.syncCode ? "Verbunden, Änderungen werden automatisch übertragen" : "Dieselbe Sammlung auf iPhone und Computer"}</small></span><em>${S.syncCode ? "An" : "Aus"}</em></button></div>
    <h3>Darstellung</h3><div class="toggle" id="themeSeg">${[["auto", "Automatisch"], ["light", "Hell"], ["dark", "Dunkel"]].map(([k, l]) => `<button data-do="theme" data-v="${k}" class="${theme() === k ? "on" : ""}" aria-pressed="${theme() === k}">${l}</button>`).join("")}</div>
    <h3>Duftberater</h3><div class="cells"><button class="cell-btn" data-do="geo"><span><b>Wetter einbeziehen</b><small>${W.geo ? "Für die Abfrage wird dein Standort auf etwa 10 km gerundet" : "Fragt einmal nach deinem Standort"}</small></span><em>${W.geo ? "An" : "Aus"}</em></button></div>
    <h3>Sicherung</h3><div class="cells"><button class="cell-btn" data-do="export"><span><b>Sammlung als Datei sichern</b><small>${S.items.length} Düfte und ${S.wish.length} gemerkte</small></span></button><button class="cell-btn" data-do="import"><span><b>Sicherung laden</b><small>Ersetzt die Sammlung auf diesem Gerät</small></span></button></div>
    <p class="muted small foot-l"><a class="link" href="/impressum">Impressum</a><a class="link" href="/datenschutz">Datenschutz</a></p>`);
}
async function exportFile() {
  const name = `duftarchiv-${new Date().toISOString().slice(0, 10)}.json`, file = new File([JSON.stringify({ items: S.items, imgChoice: S.imgChoice, wish: S.wish }, null, 2)], name, { type: "application/json" });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
}
$("importFile").onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (!Array.isArray(d.items) || !d.items.every(p => p && +p.id && p.name && p.brand)) throw 0;
    if (confirm(`${d.items.length} Düfte laden? Deine aktuelle Sammlung wird ersetzt${S.syncCode ? ", auch auf deinen verbundenen Geräten" : ""}.`)) {
      S.items = cleanItems(d.items); S.imgChoice = d.imgChoice || {}; if (Array.isArray(d.wish)) S.wish = cleanWish(d.wish);
      save(); closeOv("genericOverlay"); toast("Sicherung geladen");
    }
  } catch { toast("Diese Datei ist keine gültige Sicherung"); }
  e.target.value = "";
};
act({
  settings, theme: d => { setTheme(d.v); settings(); }, export: exportFile, import: () => $("importFile").click(),
  geo: async () => { if (W.geo) { disableWeather(); settings(); return; } try { await enableWeather(); toast("Wetter zählt jetzt mit"); } catch (e) { toast(e.message); } settings(); },
  sync: () => { closeOv("genericOverlay"); openSync(); },
});

// ---------- Geräte verbinden ----------
const status = t => $("syncStatus").textContent = t;
function openSync() {
  $("syncCode").value = S.syncCode; $("syncOff").hidden = !S.syncCode; $("syncOn").textContent = S.syncCode ? "Jetzt abgleichen" : "Verbinden";
  status(S.syncCode ? "Verbunden. Änderungen werden automatisch übertragen." : ""); openOv("syncOverlay");
}
$("syncOn").onclick = async () => {
  const code = $("syncCode").value.trim();
  if (code.length < 8) return status("Der Code braucht mindestens 8 Zeichen.");
  status("Verbinde …"); $("syncOn").disabled = true;
  try { code === S.syncCode ? await syncNow() : await connectSync(code); status(""); closeOv("syncOverlay"); toast(`Verbunden, ${S.items.length} Düfte`); }
  catch (e) { status(e.message + "."); }
  $("syncOn").disabled = false;
};
$("syncCopy").onclick = async () => {
  const code = $("syncCode").value.trim(); if (!code) return status("Gib zuerst einen Code ein oder lass einen erzeugen.");
  try { await navigator.clipboard.writeText(code); status("Code kopiert."); } catch { $("syncCode").select(); status("Kopieren nicht erlaubt. Der Code ist markiert."); }
};
$("syncGen").onclick = () => {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint32Array(16));
  $("syncCode").value = [...r].map(x => abc[x % abc.length]).join("").replace(/(.{4})(?!$)/g, "$1-");
  status("Tippe auf Verbinden und gib den Code danach auf deinem anderen Gerät ein.");
};
$("syncOff").onclick = () => { disconnectSync(); closeOv("syncOverlay"); toast("Gerät getrennt, deine Sammlung bleibt hier"); };
$("syncDel").onclick = async () => {
  const code = $("syncCode").value.trim() || S.syncCode;
  if (code.length < 8) return status("Gib zuerst den Code ein, dessen Daten gelöscht werden sollen.");
  if (!confirm("Die online gespeicherte Sammlung zu diesem Code endgültig löschen? Die Sammlung auf diesem Gerät bleibt erhalten.")) return;
  try { await deleteOnline(code); if (code === S.syncCode) disconnectSync(); status("Online-Daten gelöscht. Dieses Gerät ist getrennt."); } catch (e) { status(e.message); }
};
$("syncCode").addEventListener("keydown", e => { if (e.key === "Enter") $("syncOn").click(); });

// ---------- Tastatur: N = hinzufügen, / = suchen, 1–4 = Bereiche, Esc = schließen ----------
document.addEventListener("keydown", e => {
  if (e.key === "Escape") return void closeTop();
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector(".overlay.show")) return;
  if (e.key === "n" || e.key === "N") { e.preventDefault(); openAdd(); }
  else if (e.key === "/") { e.preventDefault(); go("sammlung"); $("search").focus(); }
  else if ("1234".includes(e.key)) go(Object.keys(VIEWS)[e.key - 1]);
});

// ---------- Start ----------
go(location.hash.slice(1) || "heute");
if (S.syncCode) syncNow().catch(() => {});
loadWeather().catch(() => {});
let day = new Date().toDateString();
document.addEventListener("visibilitychange", () => { if (document.hidden) return; loadWeather().catch(() => {}); const d = new Date().toDateString(); if (d !== day) { day = d; changed(); } });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
