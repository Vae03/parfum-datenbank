// Heute: Duftberater mit Begründung, Rückfrage zum letzten Duft, Woche, Rückblick
import { dayKey, diary, logOf, OCCASIONS, partnerOf, profileOf, reasonsOf, recommend, streak } from "./engine.js";
import { $, S, I, act, aura, bg, degC, display, enableWeather, esc, imgOf, motion, save, setOcc, toast, W, weatherNow } from "./core.js";
import { emptyState } from "./collection.js";
import { recapYear } from "./recap.js";

let pick = 0, whyOpen = false, lastTop = null, second = "";      // second: Tag und Anzahl, zu denen noch ein weiterer Duft gewünscht ist
const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const name2 = p => p.fake ? `${p.brand} ${p.name}` : p.brand;

// In der Liste steht, was diesen Duft auszeichnet; das Wetter passt dort meist bei allen
const why1 = x => { const good = reasonsOf(x, 5).filter(f => f.good); return (good.find(f => f.key !== "klima") || good[0])?.text || name2(x.p); };

function feedbackCard(now) {
  let best = null;
  S.items.forEach(p => logOf(p).forEach(e => { const h = (now - e.t) / 36e5; if (!("v" in e) && h >= 4 && h < 96 && (!best || e.t > best.e.t)) best = { p, e }; }));
  if (!best) return "";
  const d = Math.round((new Date(now).setHours(12, 0, 0, 0) - new Date(best.e.t).setHours(12, 0, 0, 0)) / 864e5), b = (v, t) => `<button class="btn ghost" data-do="fb" data-id="${best.p.id}" data-t="${best.e.t}" data-v="${v}">${t}</button>`;
  return `<div class="ask"><span class="thumb" style="${bg(imgOf(best.p))}"></span><div><b>Wie war ${esc(display(best.p))} ${d === 0 ? "heute" : d === 1 ? "gestern" : `am ${new Date(best.e.t).toLocaleDateString("de-DE", { weekday: "long" })}`}?</b><small>Deine Antwort verbessert die nächsten Vorschläge.</small></div>
    <div class="ask-b">${b(1, "Toll")}${b(0, "Okay")}${b(-1, "Nicht so")}</div></div>`;
}

function week(now) {
  const days = diary(S.items), n = streak(S.items, now), cells = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); const k = dayKey(d), list = days.get(k) || [], p = list.at(-1)?.p;
    cells.push(`<button data-do="day" data-k="${k}" class="${i ? "" : "now"}" aria-label="${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}: ${p ? esc(list.map(x => display(x.p)).join(", ")) : "kein Eintrag"}"><small>${WD[d.getDay()]}</small><span class="thumb${p ? "" : " none"}"${p ? ` style="${bg(imgOf(p))}"` : ""}>${p ? list.length > 1 ? `<em>${list.length}</em>` : "" : d.getDate()}</span></button>`);
  }
  return `<div class="h-row"><h2>Deine Woche</h2>${n > 1 ? `<span class="muted">${n} Tage in Folge</span>` : ""}</div><div class="week">${cells.join("")}</div>`;
}

const wornRow = ({ p, e }) => `<div class="cell-btn"><span class="thumb" style="${bg(imgOf(p))}"></span><span><b>${esc(display(p))}</b><small>Trägst du heute</small></span><button class="link" data-do="unwear" data-id="${p.id}" data-t="${e.t}">Zurücknehmen</button></div>`;

export function renderToday() {
  const now = new Date(), w = weatherNow(now);
  $("hDate").textContent = now.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  if (!S.items.length) { $("heute").innerHTML = emptyState(); return; }

  const ranked = recommend(S.items, { now, temp: w?.temp ?? null, occ: S.occ }), today = diary(S.items).get(dayKey(now)) || [];
  // Ändert sich der beste Duft (Wetter, Anlass, getragen), beginnt die Auswahl wieder vorn
  const top = ranked[0]?.p.id; if (top !== lastTop) { pick = 0; lastTop = top; }
  const r = ranked[pick % (ranked.length || 1)], rest = ranked.filter(x => x !== r).slice(0, 3);

  const context = `<div class="ctx">
    ${w ? `<span class="pill">${I[w.icon]}<span><span class="wide">${w.prefix} </span>${degC(w.temp)}<span class="wide">, ${w.label}</span></span></span>` : `<button class="pill" data-do="weather">${I.geo}${W.geo ? "Wetter neu laden" : "Wetter einbeziehen"}</button>`}
    <div class="chips hscroll" role="group" aria-label="Anlass">${Object.entries(OCCASIONS).map(([k, o]) => `<button class="chip${S.occ === k ? " on" : ""}" data-do="occ" data-k="${k}" aria-pressed="${S.occ === k}">${o.label}</button>`).join("")}</div></div>`;

  // Schon etwas aufgetragen: dann zeigt die Seite diesen Duft statt des nächsten Vorschlags
  const wearing = today.length && second !== dayKey(now) + today.length, cur = today.at(-1), mate = wearing && partnerOf(S.items.filter(p => p === cur.p || !today.some(x => x.p === p)), cur.p);
  const worn = !today.length ? "" : !wearing ? `<div class="cells worn-today">${today.map(wornRow).join("")}</div>` : `
    <article class="hero-card">
      <button class="aura hero-img" style="${aura(profileOf(cur.p).colors)}" data-do="detail" data-id="${cur.p.id}" aria-label="${esc(display(cur.p))} ansehen"><i style="${bg(imgOf(cur.p))}"></i></button>
      <div class="hero-txt">
        <p class="fit">Trägst du heute</p>
        <h2>${esc(display(cur.p))}</h2><p class="muted">${esc(name2(cur.p))}</p>
        <p class="worn-n">${cur.p.worn === 1 ? "Zum ersten Mal getragen." : `Schon ${cur.p.worn}-mal getragen.`}${today.length > 1 ? ` Heute auch: ${today.slice(0, -1).map(x => esc(display(x.p))).join(", ")}.` : ""}</p>
        ${mate ? `<button class="cell-btn mate" data-do="layer" data-a="${mate.first.id}" data-b="${mate.second.id}"><span class="thumb" style="${bg(imgOf(mate.other))}"></span><span><b>Dazu passt ${esc(display(mate.other))}</b><small>Layering, Harmonie ${mate.score} von 100</small></span>${I.next}</button>` : ""}
        <div class="hero-act"><button class="btn ghost" data-do="unwear" data-id="${cur.p.id}" data-t="${cur.e.t}">Zurücknehmen</button>${r ? `<button class="btn ghost" data-do="second">${today.length > 1 ? "Noch ein Duft" : "Zweiter Duft"}</button>` : ""}</div>
      </div>
    </article>`;

  const hero = wearing ? "" : !r ? `<div class="empty">${today.length ? "Du hast heute schon alles getragen, was infrage kommt." : "Alle Flaschen sind leer. Zeit für Nachschub."}</div>` : `
    <article class="hero-card" data-key="${r.p.id}">
      <button class="aura hero-img" style="${aura(profileOf(r.p).colors)}" data-do="detail" data-id="${r.p.id}" aria-label="${esc(display(r.p))} ansehen"><i style="${bg(imgOf(r.p))}"></i></button>
      <div class="hero-txt">
        <p class="fit">${today.length > 1 ? "Als weiterer Duft, " : today.length ? "Als zweiter Duft, " : ""}${r.score} % Passung</p>
        <h2>${esc(display(r.p))}</h2><p class="muted">${esc(name2(r.p))}</p>
        <ul class="why">${reasonsOf(r).map(f => `<li class="${f.good ? "" : "con"}">${f.good ? I.check : I.minus}${esc(f.text)}</li>`).join("")}</ul>
        <div class="hero-act"><button class="btn primary" data-do="wear" data-id="${r.p.id}">Heute tragen</button>${ranked.length > 1 ? `<button class="btn ghost" data-do="other">Anderer Duft</button>` : ""}</div>
        <details class="calc"${whyOpen ? " open" : ""}><summary>So kommt die Bewertung zustande</summary>
          <div class="bars">${r.factors.map(f => `<div><span>${f.label}<small>zählt ${Math.round(f.weight * 100)} %</small></span><b>${Math.round(f.value * 100)}</b><span class="meter" aria-hidden="true"><i style="width:${Math.round(f.value * 100)}%"></i></span><small class="bar-t">${esc(f.text)}</small></div>`).join("")}</div>
          ${w ? `<p class="muted small">Wetterdaten: <a class="link" href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0)</p>` : ""}
        </details>
      </div>
    </article>`;

  const y = recapYear(now);
  $("heute").innerHTML = `${context}${worn}${hero}${feedbackCard(+now)}
    ${rest.length && !wearing ? `<h2>Passt auch</h2><div class="cells">${rest.map(x => `<button class="cell-btn" data-do="choose" data-id="${x.p.id}"><span class="thumb" style="${bg(imgOf(x.p))}"></span><span><b>${esc(display(x.p))}</b><small>${esc(why1(x))}</small></span><em>${x.score} %</em></button>`).join("")}</div>` : ""}
    ${week(now)}
    ${y ? `<button class="recap-tile" data-do="recap" data-y="${y}">${I.gift}<span><b>Dein Duftjahr ${y}</b><small>Dein Rückblick ist da</small></span>${I.next}</button>` : ""}`;
  $("heute").querySelector(".calc")?.addEventListener("toggle", e => { whyOpen = e.target.open; });
}
const more = () => { const n = (diary(S.items).get(dayKey(Date.now())) || []).length; if (n) second = dayKey(Date.now()) + n; };
const ranks = () => recommend(S.items, { now: new Date(), temp: weatherNow()?.temp ?? null, occ: S.occ });
act({
  occ: d => { setOcc(d.k); lastTop = null; more(); renderToday(); },
  other: () => { pick++; renderToday(); $("heute").querySelector("[data-do=other]")?.focus({ preventScroll: true }); },
  second: () => { more(); renderToday(); scrollTo({ top: 0 }); },
  choose: d => { pick = ranks().findIndex(x => x.p.id === +d.id); renderToday(); $("heute").querySelector(".hero-card").scrollIntoView({ block: "center", behavior: motion() }); },
  fb: d => { const p = S.items.find(x => x.id === +d.id); if (!p) return; p.log = logOf(p).map(e => e.t === +d.t ? { ...e, v: +d.v } : e); save(); toast(+d.v > 0 ? "Freut mich, merke ich mir" : "Danke, merke ich mir"); },
  weather: async (_, el) => { el.disabled = true; el.lastChild.textContent = "Standort wird bestimmt …"; try { await enableWeather(); toast("Wetter zählt jetzt mit"); } catch (e) { toast(e.message); renderToday(); } },
});
