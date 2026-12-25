// Profil: Duft-DNA, Lücken, Tagebuch, Rangliste, Kosten
import { costPerWear, dayKey, diary, dna, levelOf, streak } from "./engine.js";
import { $, S, I, act, bg, degC, display, esc, euro, imgOf, isOpen, num, openSheet } from "./core.js";
import { emptyState, unwear, wear } from "./collection.js";
import { focusSeason, ranking, rankCells } from "./discover.js";
import { go } from "./app.js";

export const FAMILY = { Frisch: "var(--f1)", Blumig: "var(--f2)", Fruchtig: "var(--f3)", Süß: "var(--f4)", Würzig: "var(--f5)", Holzig: "var(--f6)" };
/** Duftblüte: ein Blatt je Duftfamilie, die Fläche entspricht dem Anteil */
export function bloom(axes) {
  const max = Math.max(...axes.map(a => a.pct)), R = 78, C = 130, pt = (r, a) => `${(C + r * Math.cos(a)).toFixed(1)} ${(C + r * Math.sin(a)).toFixed(1)}`;
  const petals = axes.map((x, i) => {
    const r = 12 + (R - 12) * Math.sqrt(x.pct / max), a = -Math.PI / 2 + i * Math.PI / 3, h = Math.PI / 6 - .035, tx = C + 104 * Math.cos(a), ty = C + 104 * Math.sin(a);
    return `<path d="M${pt(6, a)}L${pt(r * .86, a - h)}Q${pt(r * 1.16, a)} ${pt(r * .86, a + h)}Z" fill="${FAMILY[x.name]}" stroke="${FAMILY[x.name]}" stroke-width="6" stroke-linejoin="round" style="--d:${i * 50}ms"/>
      <text x="${tx.toFixed(1)}" y="${(ty - 3).toFixed(1)}" text-anchor="middle">${x.name}</text><text x="${tx.toFixed(1)}" y="${(ty + 13).toFixed(1)}" text-anchor="middle" class="v">${x.pct} %</text>`;
  }).join("");
  return `<svg class="bloom" viewBox="-12 0 284 260" role="img" aria-label="Anteile: ${axes.map(a => `${a.name} ${a.pct} Prozent`).join(", ")}">${petals}</svg>`;
}

// ---------- Tagebuch ----------
let month = null;
function calendar() {
  const now = new Date(); month ??= new Date(now.getFullYear(), now.getMonth(), 1);
  const days = diary(S.items), first = (month.getDay() + 6) % 7, n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(), today = dayKey(now), isNow = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  let cells = "<span></span>".repeat(first), used = 0;
  for (let i = 1; i <= n; i++) {
    const d = new Date(month.getFullYear(), month.getMonth(), i, 12), k = dayKey(d), list = days.get(k) || [], p = list.at(-1)?.p; if (p) used++;
    cells += `<button data-do="day" data-k="${k}" class="${k === today ? "now" : ""}${p ? " has" : ""}"${d > now && k !== today ? " disabled" : ""} aria-label="${d.toLocaleDateString("de-DE", { day: "numeric", month: "long" })}${p ? ": " + esc(list.map(x => display(x.p)).join(", ")) : ""}">${p ? `<span class="thumb" style="${bg(imgOf(p))}"></span>` : ""}<small>${i}</small></button>`;
  }
  return `<div class="cal"><div class="cal-h"><button class="icon-btn" data-do="month" data-n="-1" aria-label="Voriger Monat">${I.prev}</button><b>${month.toLocaleDateString("de-DE", { month: "long", year: "numeric" })}</b><button class="icon-btn" data-do="month" data-n="1" aria-label="Nächster Monat"${isNow ? " disabled" : ""}>${I.next}</button></div>
    <div class="cal-g cal-w" aria-hidden="true">${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map(x => `<small>${x}</small>`).join("")}</div><div class="cal-g">${cells}</div>
    <p class="muted small">${used ? `An ${used} ${used === 1 ? "Tag" : "Tagen"} eingetragen.` : "Noch nichts eingetragen."} Tippe auf einen Tag, um etwas nachzutragen.</p></div>`;
}
let openDay = null;
function daySheet(k) {
  openDay = k; const [y, m, d] = k.split("-").map(Number), date = new Date(y, m - 1, d, 12), list = diary(S.items).get(k) || [], today = k === dayKey(Date.now());
  const V = { 1: "Fandest du toll", 0: "War okay", "-1": "War nicht so deins" };
  openSheet(date.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }), `
    ${list.length ? `<div class="cells">${list.map(({ p, e }) => `<div class="cell-btn"><span class="thumb" style="${bg(imgOf(p))}"></span><span><b>${esc(display(p))}</b><small>${[e.c != null && degC(e.c), V[e.v]].filter(Boolean).join(", ") || esc(p.brand)}</small></span><button class="link danger" data-do="dayDel" data-id="${p.id}" data-t="${e.t}">Entfernen</button></div>`).join("")}</div>` : `<p class="muted">Noch kein Duft eingetragen.</p>`}
    <h3>${today ? "Heute getragen" : "Nachtragen"}</h3>
    <div class="cells">${[...S.items].filter(p => !list.some(x => x.p === p)).sort((a, b) => (b.lastWorn || 0) - (a.lastWorn || 0) || display(a).localeCompare(display(b), "de")).map(p => `<button class="cell-btn" data-do="dayAdd" data-id="${p.id}"><span class="thumb" style="${bg(imgOf(p))}"></span><span><b>${esc(display(p))}</b><small>${esc(p.fake ? `${p.brand} ${p.name}` : p.brand)}</small></span>${I.plus}</button>`).join("")}</div>`);
}

export function renderProfile() {
  const d = dna(S.items), n = streak(S.items);
  $("pSub").textContent = d ? `Du magst es ${d.type}` : "";
  if (!S.items.length) { $("profil").innerHTML = emptyState(); return; }
  const act = S.items.filter(p => !p.empty), paid = act.filter(p => p.price), value = paid.reduce((s, p) => s + p.price, 0), costs = S.items.map(p => [p, costPerWear(p)]).filter(x => x[1]).sort((a, b) => a[1] - b[1]), low = act.filter(p => { const l = levelOf(p); return l && l.pct <= 15; }), rank = ranking();
  $("profil").innerHTML = `
    <div class="duo">
      <div class="panel"><h2>Duft-DNA</h2>${d ? `${bloom(d.axes)}<p class="muted small">Berechnet aus den Duftrichtungen deiner Sammlung. Was du oft trägst, zählt mehr.</p>` : `<p class="muted">Dafür fehlen noch Noten oder Duftrichtungen.</p>`}</div>
      <div class="panel">${d ? `<h2>Was dich ausmacht</h2><div class="acc">${d.accords.map(a => `<div><span>${esc(a.name)}</span><span class="acc-b"><i style="width:${Math.round(a.share / d.accords[0].share * 100)}%;background:${a.color}"></i></span><b>${Math.round(a.share * 100)} %</b></div>`).join("")}</div>
        <h3>Häufigste Noten</h3><p>${d.notes.slice(0, 6).map(x => `${esc(x.name)} (${x.count})`).join(", ")}</p>
        <h3>Was noch fehlt</h3>${d.missing.length ? `<p>Für ${d.missing.join(" und ")} hast du bisher nichts, das richtig passt.</p><button class="btn ghost" data-do="gap" data-s="${d.missing[0]}">Düfte für ${d.missing[0]} finden</button>` : `<p>Nichts. Für jede Jahreszeit ist ein passender Duft da.</p>`}` : ""}</div>
    </div>
    <div class="h-row"><h2>Tagebuch</h2>${n > 1 ? `<span class="muted">${n} Tage in Folge</span>` : ""}</div><div id="calBox">${calendar()}</div>
    ${low.length ? `<h2>Bald leer</h2><div class="cells">${low.map(p => `<button class="cell-btn" data-do="detail" data-id="${p.id}"><span class="thumb" style="${bg(imgOf(p))}"></span><span><b>${esc(display(p))}</b><small>Reicht noch für etwa ${levelOf(p).wearsLeft}-mal</small></span>${I.next}</button>`).join("")}</div>` : ""}
    <h2>Rangliste</h2>${rank.length > 1 ? `<div class="cells">${rankCells(5)}</div>` : `<div class="cells"><button class="cell-btn" data-do="duel"${S.items.length < 2 ? " disabled" : ""}><span class="ico">${I.trophy}</span><span><b>Finde deine Nummer eins</b><small>Ein paar Duelle reichen für den Anfang</small></span>${I.next}</button></div>`}
    <h2>Kosten</h2>${costs.length ? `<div class="cells">${paid.length ? `<div class="cell-btn plain"><span><b>Wert deiner Flaschen</b><small>${paid.length} von ${act.length} mit Preis</small></span><em>${euro(value)}</em></div>` : ""}${costs.slice(0, 3).map(([p, c]) => `<button class="cell-btn" data-do="detail" data-id="${p.id}"><span class="thumb" style="${bg(imgOf(p))}"></span><span><b>${esc(display(p))}</b><small>${num(p.price, p.price % 1 ? 2 : 0)} €, ${p.worn}-mal getragen</small></span><em>${euro(c)} pro Tragen</em></button>`).join("")}</div>` : `<p class="muted">Trag bei einem Duft Größe und Preis ein. Dann siehst du hier, was einmal Tragen kostet.</p>`}
    <button class="recap-tile" data-do="recap" data-y="${new Date().getFullYear()}">${I.gift}<span><b>Dein Duftjahr ${new Date().getFullYear()}</b><small>Rückblick ansehen und teilen</small></span>${I.next}</button>`;
}
act({
  month: d => { month = new Date(month.getFullYear(), month.getMonth() + +d.n, 1); $("calBox").innerHTML = calendar(); },
  day: d => daySheet(d.k), gap: d => { focusSeason(d.s); go("entdecken"); },
  dayAdd: d => { const [y, m, t] = openDay.split("-").map(Number); wear(d.id, openDay === dayKey(Date.now()) ? Date.now() : +new Date(y, m - 1, t, 12)); if (isOpen("genericOverlay")) daySheet(openDay); },
  dayDel: d => { unwear(d.id, d.t); if (isOpen("genericOverlay")) daySheet(openDay); },
});
