// Sammlung: Filter, Raster und Liste, Tragen, Leeren, Entfernen
import { nk, logOf } from "./engine.js";
import { $, S, I, act, ago, bg, closeOv, display, esc, imgOf, isOpen, save, seasonDots, SEASON_ICON, store, toast, weatherNow } from "./core.js";
import { openDetail } from "./detail.js";

const SEASONS = ["Frühling", "Sommer", "Herbst", "Winter"], VIEW_KEY = "parfum-view";
const noteFilter = new Map();   // nk(Note) -> Anzeigename
let seasonFilter = null, view = store.getItem(VIEW_KEY) || "grid";
const find = id => S.items.find(x => x.id === +id);
const refresh = id => { if (isOpen("detailOverlay") && $("drawer").dataset.id === String(id)) openDetail(id); };

/** Einmal tragen; mit t auch für einen vergangenen Tag */
export function wear(id, t = Date.now()) {
  const p = find(id); if (!p) return;
  const past = Date.now() - t > 36e5, e = { t };
  if (!past) { e.o = S.occ; const w = weatherNow(); if (w) e.c = Math.round(w.temp); }
  p.log = [...logOf(p), e].sort((a, b) => a.t - b.t); p.worn++; p.lastWorn = p.log.at(-1).t;
  save(); refresh(id);
  document.querySelectorAll(`[data-count="${p.id}"]`).forEach(el => el.classList.add("bump"));
  toast(past ? `${display(p)} nachgetragen` : `${display(p)} getragen, insgesamt ${p.worn}-mal`, { label: "Rückgängig", run: () => unwear(id, t) });
}
/** Letztes (oder genau dieses) Tragen zurücknehmen */
export function unwear(id, t) {
  const p = find(id); if (!p || !p.worn) return;
  const log = logOf(p), i = t ? log.findIndex(e => e.t === +t) : log.length - 1;
  p.log = log.filter((_, j) => j !== i); p.worn--; p.lastWorn = p.log.at(-1)?.t ?? null;
  if (!p.log.length) delete p.log;
  save(); refresh(id);
}
// Sofort löschen, mit „Rückgängig“ im Hinweis
function del(id) {
  const i = S.items.findIndex(x => x.id === +id); if (i < 0) return;
  const [p] = S.items.splice(i, 1);
  save(); closeOv("detailOverlay");
  toast(`„${display(p)}“ entfernt`, { label: "Rückgängig", run: () => { S.items.splice(Math.min(i, S.items.length), 0, p); save(); toast("Wiederhergestellt"); } });
}
// Leer gegangen → ausgegraut ganz unten; nachgekauft → volle Flasche
function setEmpty(id, empty) {
  const p = find(id); if (!p) return;
  if (empty) p.empty = Date.now(); else { delete p.empty; p.bought = (p.bought || 1) + 1; p.fill = { pct: 100, worn: p.worn }; }
  save(); refresh(id);
  toast(empty ? `${display(p)} ist leer und steht jetzt unten` : `${display(p)} nachgekauft, ${p.bought}. Flasche`, empty ? { label: "Rückgängig", run: () => { delete p.empty; save(); refresh(id); } } : null);
}
act({ wear: d => wear(d.id), unwear: d => unwear(d.id, d.t), del: d => del(d.id), empty: d => setEmpty(d.id, true), refill: d => setEmpty(d.id, false), detail: d => openDetail(+d.id) });

const cornerBtns = p => `<div class="corner">
  ${p.empty ? "" : `<button data-do="empty" data-id="${p.id}" title="Leer gegangen" aria-label="${esc(display(p))} als leer markieren">${I.empty}</button>`}
  <button class="x" data-do="del" data-id="${p.id}" title="Aus der Sammlung entfernen" aria-label="${esc(display(p))} entfernen">${I.close}</button></div>`;
export const refillBtn = p => `<button class="refill" data-do="refill" data-id="${p.id}">${I.refill}Nachgekauft</button>`;
export const quick = p => `<div class="quick">
  <button data-do="unwear" data-id="${p.id}" title="Einmal abziehen" aria-label="Einmal abziehen">${I.minus}</button>
  <b data-count="${p.id}">${p.worn}</b>
  <button class="plus" data-do="wear" data-id="${p.id}" title="Heute getragen" aria-label="Heute getragen">${I.plus}</button></div>`;
const dupeLine = p => p.fake ? `Dupe: <b>${esc(p.fake)}</b>` : "Original";

// ---------- Noten-Filter ----------
const notesOf = p => new Set([...p.top, ...p.heart, ...p.base].map(nk).filter(Boolean));
// „Tabak“ trifft auch „Tabakblatt“, „Weißer Moschus“ trifft „Moschus“ usw.
const noteHit = (s, k) => { for (const n of s) if (n.includes(k)) return true; return false; };
const hasAllNotes = (p, extra) => { const keys = [...noteFilter.keys(), ...(extra ? [extra] : [])]; if (!keys.length) return true; const s = notesOf(p); return keys.every(k => noteHit(s, k)); };
function renderNotes(base) {
  // base = Düfte nach Textsuche + Jahreszeit; Zähler = Treffer, wenn man diese Note zusätzlich ankreuzt
  const names = new Map(), cnt = new Map();
  S.items.forEach(p => [...p.top, ...p.heart, ...p.base].forEach(n => { const k = nk(n); if (k && !names.has(k)) names.set(k, n); }));
  const matching = base.filter(p => hasAllNotes(p));
  for (const k of names.keys()) cnt.set(k, matching.filter(p => noteHit(notesOf(p), k)).length);
  const f = nk($("noteSearch").value);
  const all = [...names.entries()]
    .filter(([k, n]) => !f || k.includes(f))
    .sort((x, y) => noteFilter.has(y[0]) - noteFilter.has(x[0]) || (cnt.get(y[0]) || 0) - (cnt.get(x[0]) || 0) || x[1].localeCompare(y[1], "de"));
  $("noteList").innerHTML = all.length ? all.map(([k, n]) => {
    const on = noteFilter.has(k), c = cnt.get(k) || 0;
    return `<label class="np-item${on ? " on" : ""}${!on && !c ? " off" : ""}"><input type="checkbox" value="${esc(k)}" data-n="${esc(n)}"${on ? " checked" : ""}${!on && !c ? " disabled" : ""}><span>${esc(n)}</span><em>${c}</em></label>`;
  }).join("") : `<div class="np-empty">${names.size ? "Keine Note gefunden." : "Noch keine Noten in deiner Sammlung."}</div>`;
  $("notesCount").textContent = noteFilter.size ? " · " + noteFilter.size : "";
  $("notesBtn").classList.toggle("on", noteFilter.size > 0);
  $("noteTags").innerHTML = noteFilter.size ? [...noteFilter].map(([k, n]) => `<button class="note-tag" data-k="${esc(k)}" title="Filter entfernen">${esc(n)}<span aria-hidden="true">×</span></button>`).join("") + `<button class="link" data-clear>Alle entfernen</button>` : "";
}

export function renderCollection() {
  const q = nk($("search").value);
  const base = S.items.filter(p =>
    (!q || nk([p.fake, p.name, p.brand, ...p.top, ...p.heart, ...p.base].join(" ")).includes(q)) &&
    (!seasonFilter || p.seasons.includes(seasonFilter)));
  const list = base.filter(p => hasAllNotes(p));
  renderNotes(base);
  const sorters = {
    new: (a, b) => b.id - a.id, worn: (a, b) => b.worn - a.worn,
    last: (a, b) => (b.lastWorn || 0) - (a.lastWorn || 0),
    stars: (a, b) => (b.stars || 0) - (a.stars || 0) || (b.elo || 1000) - (a.elo || 1000),
    az: (a, b) => display(a).localeCompare(display(b), "de"),
    brand: (a, b) => a.brand.localeCompare(b.brand, "de") || a.name.localeCompare(b.name, "de"),
  };
  list.sort((a, b) => (!!a.empty - !!b.empty) || sorters[$("sort").value](a, b));   // leere immer ganz unten

  $("sCount").textContent = S.items.filter(p => !p.empty).length;
  $("sWorn").textContent = S.items.reduce((s, p) => s + p.worn, 0);
  [["vGrid", "grid"], ["vList", "list"]].forEach(([id, v]) => { $(id).classList.toggle("on", view === v); $(id).setAttribute("aria-pressed", view === v); });
  $("tools").hidden = !S.items.length;

  const box = $("list"); box.className = "";
  if (!S.items.length) { box.innerHTML = emptyState(); return; }
  if (!list.length) { box.innerHTML = `<div class="empty">${noteFilter.size ? `Kein Duft enthält ${[...noteFilter.values()].map(esc).join(" und ")}.` : "Keine Treffer."}</div>`; return; }

  if (view === "grid") {
    box.className = "grid";
    box.innerHTML = list.map(p => `
      <article class="card${p.empty ? " is-empty" : ""}" data-do="detail" data-id="${p.id}">
        ${p.empty ? `<span class="badge">Leer</span>` : ""}
        ${cornerBtns(p)}
        <div class="card-img" style="${bg(imgOf(p))}"></div>
        <div class="card-body">
          <div class="brand">${esc(p.brand)}</div>
          <button class="name" data-do="detail" data-id="${p.id}">${esc(p.name)}</button>
          <div class="dupe">${dupeLine(p)}</div>
          <div class="card-foot">${seasonDots(p.seasons)}${p.empty ? refillBtn(p) : quick(p)}</div>
        </div>
      </article>`).join("");
  } else {
    box.className = "rows";
    box.innerHTML = list.map(p => `
      <div class="row${p.empty ? " is-empty" : ""}" data-do="detail" data-id="${p.id}">
        <div class="row-img" style="${bg(imgOf(p))}"></div>
        <div><div class="brand">${esc(p.brand)}</div><button class="name" data-do="detail" data-id="${p.id}">${esc(p.name)}</button></div>
        <div class="dupe col-dupe">${dupeLine(p)}</div>
        <div class="last">${p.empty ? "leer seit " + ago(p.empty).replace(/^vor /, "") : p.worn && !p.lastWorn ? "" : ago(p.lastWorn)}</div>
        ${p.empty ? refillBtn(p) : quick(p)}
        ${cornerBtns(p)}
      </div>`).join("");
  }
}
export const emptyState = () => `<div class="empty"><h2>Noch kein Duft da</h2><p>Such deinen ersten Duft. Noten, Jahreszeit und Bild kommen automatisch.</p>
  <button class="btn primary" data-do="add">${I.plus}Duft hinzufügen</button><button class="btn ghost" data-do="sync">Sammlung von anderem Gerät holen</button></div>`;

// ---------- Werkzeuge ----------
$("search").addEventListener("input", renderCollection);
$("notesBtn").onclick = () => { const open = $("notesPanel").hidden; $("notesPanel").hidden = !open; $("notesBtn").setAttribute("aria-expanded", open); };
$("noteSearch").addEventListener("input", renderCollection);
$("noteList").addEventListener("change", e => {
  const cb = e.target; if (cb.type !== "checkbox") return;
  cb.checked ? noteFilter.set(cb.value, cb.dataset.n) : noteFilter.delete(cb.value); renderCollection();
});
$("noteReset").onclick = () => { noteFilter.clear(); $("noteSearch").value = ""; renderCollection(); };
$("noteTags").onclick = e => {
  if (e.target.closest("[data-clear]")) { noteFilter.clear(); return renderCollection(); }
  const t = e.target.closest(".note-tag"); if (t) { noteFilter.delete(t.dataset.k); renderCollection(); }
};
$("sort").addEventListener("change", renderCollection);
const setView = v => { view = v; store.setItem(VIEW_KEY, v); renderCollection(); };
$("vGrid").onclick = () => setView("grid"); $("vList").onclick = () => setView("list");
$("seasonChips").innerHTML = SEASONS.map(s => `<button class="chip" aria-pressed="false" data-s="${s}">${SEASON_ICON[s]}${s}</button>`).join("");
$("seasonChips").onclick = e => {
  const s = e.target.closest(".chip")?.dataset.s; if (!s) return;
  seasonFilter = seasonFilter === s ? null : s;
  document.querySelectorAll("#seasonChips .chip").forEach(c => { const on = c.dataset.s === seasonFilter; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
  renderCollection();
};
