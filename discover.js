// Entdecken: passende Düfte aus der Datenbank, Merkliste, Duell und Layering
import { bestLayers, elo, layer, nk, owns, pickDuel, profileOf, SEASONS } from "./engine.js";
import { $, S, I, act, aura, bg, display, esc, hideId, imgOf, isOpen, net, openSheet, save, SEASON_ICON, store, toast } from "./core.js";
import { keep } from "./detail.js";

// ---------- Anfragen ----------
const seedOf = p => p.fragranticaId ? { id: p.fragranticaId } : { accords: p.accords || [], notes: [...p.top, ...p.heart, ...p.base] };
async function ask(body) {
  const r = await net("/api/discover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("Datenbank nicht erreichbar");
  return (await r.json()).results.map(keep);
}
const simCache = new Map();
export async function similarTo(p) {
  const seed = "worn" in p ? seedOf(p) : { id: p.id }, key = JSON.stringify(seed);
  if (!simCache.has(key)) simCache.set(key, await ask({ seeds: [seed], limit: 10 }));
  return simCache.get(key);
}

// ---------- Karte ----------
export function card(d, { compact, why } = {}) {
  keep(d); const on = S.wish.some(w => w.id === d.id), own = owns(S.items, d);
  return `<article class="card find${compact ? " compact" : ""}" data-do="db" data-id="${d.id}">
    ${compact ? "" : `<div class="corner">${why ? `<button data-do="hide" data-id="${d.id}" aria-label="${esc(d.name)} ausblenden" title="Kein Interesse">${I.close}</button>` : ""}<button class="x${on ? " on" : ""}" data-do="wish" data-id="${d.id}" aria-label="${esc(d.name)} merken" aria-pressed="${on}" title="Merken">${I.mark}</button></div>`}
    <div class="card-img" style="${bg(imgOf(d))}"></div>
    <div class="card-body"><div class="brand">${esc(d.brand)}</div><button class="name" data-do="db" data-id="${d.id}">${esc(d.name)}</button>
      ${own ? `<div class="dupe">In deiner Sammlung</div>` : d.match ? `<div class="dupe wrapd">${why ? `<b>Wie ${esc(why)}:</b> ` : ""}${esc((d.shared || []).join(", "))}</div>` : ""}
    </div></article>`;
}
export function remember(d) {
  const i = S.wish.findIndex(w => w.id === d.id);
  if (i >= 0) { S.wish.splice(i, 1); toast(`${d.name} von der Merkliste entfernt`); }
  else { const { match, seed, shared, u, ...rest } = d; S.wish.unshift({ ...rest, added: Date.now() }); toast(`${d.name} gemerkt`); }
  save();
}

// ---------- Vorschläge ----------
let season = null, state = { key: "", list: null, seeds: [], err: "" };
const CACHE = "parfum-disc";
function request() {
  const liked = S.items.filter(p => !(p.stars && p.stars <= 2) && profileOf(p).known);
  const seeds = liked.map(p => ({ p, w: Math.max(.2, 1 + Math.log2(1 + p.worn) + (p.stars ? p.stars - 3 : 0) + (p.duels ? ((p.elo || 1000) - 1000) / 80 : 0)) })).sort((a, b) => b.w - a.w || a.p.id - b.p.id).slice(0, 60);
  return { seeds, body: { seeds: seeds.map(({ p, w }) => ({ ...seedOf(p), w: Math.round(w * 10) / 10 })), exclude: [...S.items.map(p => p.fragranticaId).filter(Boolean), ...S.hide], season, limit: 24 } };
}
async function load() {
  const { seeds, body } = request(); if (!seeds.length) return;
  // Reihenfolge und Gewichte dürfen leicht schwanken, ohne dass neu geladen wird
  const key = JSON.stringify([body.season, body.seeds.map(s => s.id || nk(s.notes?.join())).sort(), body.exclude.length]);
  if (state.key === key) return;
  state = { key, list: null, seeds: seeds.map(s => display(s.p)), err: "" };
  try { const c = JSON.parse(store.getItem(CACHE)); if (c?.key === key) { c.list.forEach(keep); state = c; if (Date.now() - c.t < 864e5) return renderDiscover(); } } catch {}
  try { const list = await ask(body); if (state.key !== key) return; state = { ...state, list, t: Date.now() }; store.setItem(CACHE, JSON.stringify(state)); }
  catch (e) { if (state.key !== key) return; if (!state.list) state.err = e.message; }
  renderDiscover(); if (state.err) state.key = "";
}
export const focusSeason = s => { season = s; };
export function renderDiscover() {
  const active = S.items.filter(p => !p.empty).length;
  const list = (state.list || []).filter(d => !S.hide.includes(d.id) && !owns(S.items, d));
  const chips = [null, ...SEASONS].map(s => `<button class="chip${season === s ? " on" : ""}" data-do="dseason" data-s="${s || ""}" aria-pressed="${season === s}">${s ? SEASON_ICON[s] + s : "Für dich"}</button>`).join("");
  $("entdecken").innerHTML = `
    <div class="cells">
      <button class="cell-btn" data-do="duel"${S.items.length < 2 ? " disabled" : ""}><span class="ico">${I.duel}</span><span><b>Duell</b><small>${S.items.length < 2 ? "Ab zwei Düften in deiner Sammlung" : "Welcher ist besser? Daraus entsteht deine Rangliste"}</small></span>${I.next}</button>
      <button class="cell-btn" data-do="layering"${active < 2 ? " disabled" : ""}><span class="ico">${I.layers}</span><span><b>Layering</b><small>${active < 2 ? "Ab zwei Düften in deiner Sammlung" : "Zwei deiner Düfte zu einem neuen kombinieren"}</small></span>${I.next}</button>
    </div>
    ${S.wish.length ? `<h2>Merkliste</h2><div class="hscroll shelf">${S.wish.map(d => card(d, { compact: true })).join("")}</div>` : ""}
    <h2>Passt zu dir</h2>
    ${!S.items.length ? `<div class="empty">Füge ein paar Düfte hinzu, die du magst. Danach findest du hier ähnliche.</div>` : `
    <div class="chips hscroll">${chips}</div>
    ${state.err ? `<div class="empty">${esc(state.err)}.<br><button class="btn ghost" data-do="retry">Noch einmal versuchen</button></div>`
      : state.list ? list.length ? `<div class="grid">${list.map(d => card(d, { why: state.seeds[d.seed] })).join("")}</div>` : `<div class="empty">Dazu passt gerade nichts. Probier eine andere Jahreszeit.</div>`
      : `<div class="grid">${`<div class="card ghost-card"><div class="card-img"></div><div class="card-body"></div></div>`.repeat(6)}</div>`}`}`;
  load();
}
act({
  dseason: d => { season = d.s || null; renderDiscover(); }, retry: () => { state.key = ""; state.err = ""; state.list = null; renderDiscover(); },
  hide: d => { hideId(+d.id); if (state.key) state.key = JSON.stringify(JSON.parse(state.key).map((x, i) => i === 2 ? x + 1 : x)); renderDiscover(); toast("Wird nicht mehr vorgeschlagen"); },
});

// ---------- Duell ----------
let pair = null, rounds = 0;
export const ranking = () => S.items.filter(p => p.duels).sort((a, b) => (b.elo || 1000) - (a.elo || 1000));
export const rankCells = n => ranking().slice(0, n).map((p, i) => `<button class="cell-btn" data-do="detail" data-id="${p.id}"><span class="rank">${i + 1}</span><span class="thumb" style="${bg(imgOf(p))}"></span><span><b>${esc(display(p))}</b><small>${p.duels} ${p.duels === 1 ? "Duell" : "Duelle"}</small></span></button>`).join("");
function duel(next = true) {
  if (next) pair = pickDuel(S.items); if (!pair) return;
  openSheet("Duell", `<p class="muted center">Welchen würdest du lieber tragen?</p>
    <div class="duel">${pair.map((p, i) => `<button class="duel-c" data-do="win" data-i="${i}"><span class="aura" style="${aura(profileOf(p).colors)}"><i style="${bg(imgOf(p))}"></i></span><b>${esc(display(p))}</b><small>${esc(p.fake ? `${p.brand} ${p.name}` : p.brand)}</small></button>`).join("")}</div>
    <div class="center"><button class="btn ghost" data-do="skip">Kann mich nicht entscheiden</button></div>
    ${ranking().length > 1 ? `<h3>Deine Rangliste</h3><div class="cells">${rankCells(5)}</div>` : ""}`, { whenClosed: () => { if (rounds) toast(rounds === 1 ? "1 Duell zählt jetzt mit" : `${rounds} Duelle zählen jetzt mit`); rounds = 0; } });
}
act({
  duel: () => duel(), skip: () => duel(),
  win: (d, el) => {
    if (el.parentElement.classList.contains("done")) return;
    const w = pair[+d.i], l = pair[1 - d.i], [a, b] = elo(w.elo || 1000, l.elo || 1000);
    w.elo = a; l.elo = b; w.duels = (w.duels || 0) + 1; l.duels = (l.duels || 0) + 1; rounds++;
    el.classList.add("won"); el.parentElement.classList.add("done"); save(); setTimeout(() => { if (isOpen("genericOverlay") && $("gTitle").textContent === "Duell") duel(); }, 420);
  },
});

// ---------- Layering ----------
function layering(a, b) {
  const act = S.items.filter(p => !p.empty), best = bestLayers(act, 4), find = id => act.find(p => p.id === +id);
  const l = find(a) && find(b) && a !== b ? layer(find(a), find(b)) : best[0];
  if (!l) return openSheet("Layering", `<p class="muted">Bei deinen Düften fehlen noch Noten oder Duftrichtungen. Trag sie über „Bearbeiten“ nach.</p>`);
  const ca = profileOf(l.first).colors, cb = profileOf(l.second).colors, opt = sel => [...act].sort((x, y) => display(x).localeCompare(display(y), "de")).map(p => `<option value="${p.id}"${p === sel ? " selected" : ""}>${esc(display(p))}</option>`).join("");
  const verdict = l.score >= 75 ? "Greift gut ineinander" : l.score >= 55 ? "Kann gut funktionieren" : "Eher ein Experiment";
  openSheet("Layering", `
    <div class="mix aura" style="${aura([ca[0], cb[0], ca[1]])}"><i style="${bg(imgOf(l.first))}"></i><i style="${bg(imgOf(l.second))}"></i></div>
    <div class="mix-sel"><select id="mixA" aria-label="Erster Duft">${opt(l.first)}</select><span aria-hidden="true">+</span><select id="mixB" aria-label="Zweiter Duft">${opt(l.second)}</select></div>
    <p class="mix-score"><b>${verdict}</b><span class="muted">Harmonie ${l.score} von 100, geschätzt aus Noten und Stärke</span></p>
    <ol class="steps"><li>Zuerst <b>${esc(display(l.first))}</b>, ein bis zwei Sprühstöße. Er ist der kräftigere von beiden.</li><li>Kurz antrocknen lassen, dann <b>${esc(display(l.second))}</b> darüber.</li></ol>
    ${l.shared.length ? `<p>Gemeinsame Noten: ${esc(l.shared.slice(0, 5).join(", "))}.</p>` : `<p>Gemeinsame Noten haben die beiden nicht. Teste erst auf einem Papierstreifen.</p>`}
    ${l.heavy ? `<p>Beide sind sehr kräftig. Nimm von jedem nur einen Sprühstoß.</p>` : ""}
    <h3>Deine besten Paare</h3><div class="cells">${best.map(x => `<button class="cell-btn" data-do="layer" data-a="${x.first.id}" data-b="${x.second.id}"><span class="thumb" style="${bg(imgOf(x.first))}"></span><span class="thumb over" style="${bg(imgOf(x.second))}"></span><span><b>${esc(display(x.first))} + ${esc(display(x.second))}</b><small>Harmonie ${x.score}</small></span></button>`).join("")}</div>`);
  const pick = () => layering(+$("mixA").value, +$("mixB").value === +$("mixA").value ? act.find(p => p.id !== +$("mixA").value).id : +$("mixB").value);
  $("mixA").onchange = $("mixB").onchange = pick;
}
act({ layering: () => layering(), layer: d => layering(+d.a, +d.b) });
