// Detailansicht: eigener Duft (openDetail) oder ein Duft aus der Datenbank (openDb)
import { costPerWear, levelOf, partnerOf, profileOf } from "./engine.js";
import { $, S, I, act, ago, aura, bg, closeOv, describe, display, esc, euro, imgOf, isOpen, num, openOv, pyramid, save, seasonTags } from "./core.js";
import { quick, refillBtn } from "./collection.js";
import { similarTo, card, remember } from "./discover.js";
import { draftFromApi, openStep2 } from "./add.js";

const find = id => S.items.find(x => x.id === +id);
const factsOf = p => [
  p.accords?.length && ["Duftrichtung", p.accords.slice(0, 4).join(", ")],
  p.daytime && ["Tageszeit", p.daytime],
  !p.accords?.length && p.family && ["Duftfamilie", p.family],
  (p.year || p.perfumer) && ["Erschienen", [p.year, p.perfumer].filter(Boolean).join(", ")],
].filter(Boolean).map(([k, v]) => `<div class="fact"><span>${k}</span>${esc(v)}</div>`).join("");
const head = p => `<button class="round-close d-close" aria-label="Schließen" data-do="close">${I.close}</button>
  <div class="d-img aura" style="${aura(profileOf(p).colors)}"><i style="${bg(imgOf(p))}"></i></div>`;

const stars = p => `<div class="stars" role="group" aria-label="Deine Bewertung">${[1, 2, 3, 4, 5].map(n => `<button data-do="stars" data-id="${p.id}" data-v="${n}" class="${n <= (p.stars || 0) ? "on" : ""}" aria-label="${n} von 5 Sternen" aria-pressed="${n === p.stars}">${I.star}</button>`).join("")}</div>`;

function bottleSummary(p) {
  const l = levelOf(p), c = costPerWear(p);
  if (!l && !c) return `<span class="bt-t">Größe, Preis und Füllstand</span><span class="muted">Eintragen</span>`;
  return `${l ? `<span class="meter${l.pct <= 10 ? " low" : ""}" aria-hidden="true"><i style="width:${l.pct}%"></i></span>` : ""}
    <span class="bt-t">${l ? `Etwa ${l.pct} % übrig, reicht für ${l.wearsLeft}-mal` : "Kosten"}</span>${c ? `<span class="muted">${euro(c)} pro Tragen</span>` : ""}`;
}
const bottle = p => `<details class="bottle" ${isOpen("detailOverlay") && document.querySelector("#drawer .bottle")?.open ? "open" : ""}><summary id="btSum">${bottleSummary(p)}</summary>
  <div class="bt-form">
    <label>Größe<span><input data-b="size" type="number" inputmode="numeric" min="1" max="1000" value="${p.size || ""}" placeholder="100"><i class="unit">ml</i></span></label>
    <label>Preis<span><input data-b="price" type="text" inputmode="decimal" value="${p.price ? num(p.price, p.price % 1 ? 2 : 0) : ""}" placeholder="45"><i class="unit">€</i></span></label>
    <label>Sprühstöße pro Tragen<span><input data-b="sprays" type="number" inputmode="numeric" min="1" max="30" value="${p.sprays || 4}"><i class="unit"></i></span></label>
    <label class="bt-range"${p.size ? "" : " hidden"}>Füllstand anpassen<input data-b="fill" type="range" min="0" max="100" value="${levelOf(p)?.pct ?? 100}"></label>
    <p class="muted small">Gerechnet mit 0,1 ml pro Sprühstoß. Der Füllstand sinkt bei jedem Tragen mit.</p>
  </div></details>`;
$("drawer").addEventListener("change", e => {
  const k = e.target.dataset.b, p = find($("drawer").dataset.id); if (!k || !p) return;
  if (k === "fill") p.fill = { pct: +e.target.value, worn: p.worn };
  else { const v = parseFloat(e.target.value.replace(/\.(?=\d{3})/g, "").replace(",", ".")); v > 0 ? p[k] = k === "price" ? v : Math.min(1000, Math.round(v)) : delete p[k]; }
  save(); $("btSum").innerHTML = bottleSummary(p);
  const r = document.querySelector(".bt-range"); r.hidden = !p.size; if (p.size) r.querySelector("input").value = levelOf(p).pct;
});

const simBox = `<h3>Riecht ähnlich</h3><div class="hscroll shelf" id="simBox"><p class="muted">Suche …</p></div>`;
async function fillSimilar(p, key) {
  const still = () => $("drawer").dataset.id === key && $("simBox");
  try { const list = await similarTo(p); if (still()) $("simBox").innerHTML = list.length ? list.map(d => card(d, { compact: true })).join("") : `<p class="muted">Dafür fehlen Noten oder Duftrichtungen.</p>`; }
  catch { if (still()) $("simBox").innerHTML = `<p class="muted">Gerade nicht erreichbar.</p>`; }
}
function show(key) {
  $("drawer").dataset.id = key;
  if (!isOpen("detailOverlay")) { openOv("detailOverlay"); $("drawer").focus({ preventScroll: true }); }
}

let shown = null;
export function openDetail(id) {
  const p = find(id); if (!p) return;
  const same = isOpen("detailOverlay") && shown === String(id), sim = same && $("simBox")?.innerHTML;
  const mate = p.empty ? null : partnerOf(S.items, p);
  $("drawer").innerHTML = `${head(p)}
    <div class="d-body">
      <div class="brand">${esc(p.brand)}</div><h2>${esc(p.name)}</h2>
      <div class="d-dupe">${p.fake ? `Dein Dupe: <b>${esc(p.fake)}</b>` : "Du hast das Original"}</div>
      ${stars(p)}
      ${p.empty ? `<div class="d-empty">${I.empty}<div><b>Leer gegangen</b><small>${ago(p.empty)}, ${p.worn}-mal getragen</small></div>${refillBtn(p)}</div>` : ""}
      <div class="d-count"><div><b class="d-num" data-count="${p.id}">${p.worn}</b><small>mal getragen${p.lastWorn ? `, zuletzt ${ago(p.lastWorn)}` : ""}${p.bought > 1 ? `, ${p.bought}. Flasche` : ""}</small></div>${p.empty ? "" : quick(p)}</div>
      ${bottle(p)}
      ${p.description ? `<p class="pdesc">${esc(p.description)}</p>` : ""}
      <div class="pmeta">${seasonTags(p.seasons)}</div>
      <h3>Duftpyramide</h3><div class="pyr">${pyramid(p)}</div>
      ${factsOf(p) ? `<div class="facts">${factsOf(p)}</div>` : ""}
      ${mate ? `<h3>Zum Kombinieren</h3><button class="cell-btn" data-do="layer" data-a="${mate.first.id}" data-b="${mate.second.id}"><span class="thumb" style="${bg(imgOf(mate.other))}"></span><span><b>${esc(display(mate.other))}</b><small>Harmonie ${mate.score} von 100</small></span>${I.next}</button>` : ""}
      ${simBox}
      <div class="d-actions">
        <button class="link" data-do="edit" data-id="${p.id}">Bearbeiten oder Bild ändern</button>
        ${p.empty ? "" : `<button class="link" data-do="empty" data-id="${p.id}">Leer gegangen</button>`}
        <button class="link danger" data-do="del" data-id="${p.id}">Entfernen</button>
      </div>
    </div>`;
  shown = String(id); show(shown);
  if (sim) $("simBox").innerHTML = sim; else { $("drawer").scrollTop = 0; fillSimilar(p, shown); }
}

/** Duft aus der Datenbank (Entdecken, Merkliste, Ähnliche) */
const seen = new Map();
export const keep = d => (seen.set(String(d.id), d), d);
export function openDb(id) {
  const d = seen.get(String(id)) || S.wish.find(w => w.id === +id); if (!d) return;
  const own = S.items.find(p => p.fragranticaId === d.id); if (own) return openDetail(own.id);
  const on = S.wish.some(w => w.id === d.id), key = "db" + d.id;
  $("drawer").innerHTML = `${head(d)}
    <div class="d-body">
      <div class="brand">${esc(d.brand)}</div><h2>${esc(d.name)}</h2>
      <p class="pdesc">${esc(describe(d))}</p>
      <div class="d-two"><button class="btn primary" data-do="own" data-id="${d.id}">In die Sammlung</button><button class="btn ghost" data-do="wish" data-id="${d.id}" aria-pressed="${on}">${I.mark}${on ? "Gemerkt" : "Merken"}</button></div>
      <div class="pmeta">${seasonTags(d.seasons)}</div>
      <h3>Duftpyramide</h3><div class="pyr">${pyramid(d)}</div>
      ${factsOf(d) ? `<div class="facts">${factsOf(d)}</div>` : ""}
      ${simBox}
    </div>`;
  shown = key; $("drawer").scrollTop = 0; show(key); fillSimilar(d, key);
}
act({
  close: (d, el) => closeOv(el.closest(".overlay").id),
  db: d => openDb(d.id),
  stars: d => { const p = find(d.id), v = +d.v; if (!p) return; p.stars === v ? delete p.stars : p.stars = v; save(); openDetail(p.id); },
  own: d => { const x = seen.get(d.id) || S.wish.find(w => w.id === +d.id); if (!x) return; closeOv("detailOverlay"); openOv("addOverlay"); openStep2(draftFromApi({ ...x, image: imgOf(x) })); },
  wish: d => { const x = seen.get(d.id) || S.wish.find(w => w.id === +d.id); if (!x) return; remember(x); if (isOpen("detailOverlay") && $("drawer").dataset.id === "db" + x.id) { const b = $("drawer").querySelector("[data-do=wish]"), on = S.wish.some(w => w.id === x.id); b.setAttribute("aria-pressed", on); b.innerHTML = I.mark + (on ? "Gemerkt" : "Merken"); } },
});
