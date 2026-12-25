// =====================================================================
//  Rechenkern: Duftprofil, Empfehlung, Duell, Layering, DNA, Rückblick, Sync.
//  Reine Funktionen ohne Oberfläche – getestet in tests/engine.test.mjs
// =====================================================================
export const nk = s => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const DAY = 864e5;
export const SEASONS = ["Frühling", "Sommer", "Herbst", "Winter"];
export const seasonOf = d => SEASONS[[3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][d.getMonth()]];
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const dayDiff = (a, b) => Math.round((new Date(a).setHours(12, 0, 0, 0) - new Date(b).setHours(12, 0, 0, 0)) / DAY);
const deg = t => `${String(Math.round(t)).replace("-", "−")}\u00a0°C`;

// ---------- Duftprofil ----------
export const AXES = ["Frisch", "Blumig", "Fruchtig", "Süß", "Würzig", "Holzig"];
const AX = { F: 0, B: 1, R: 2, S: 3, W: 4, H: 5 };
// Duftrichtung: Wärme (−1 für Hitze … +1 für Kälte), Stärke (0…1), Farbe, Anteile an den sechs Familien
const A = {
  "holzig": [.25, .5, "#c49a6c", "H"], "zitrisch": [-.9, .25, "#f7d64a", "F"], "pudrig": [.15, .4, "#e8c6d2", "BBS"], "süß": [.6, .7, "#f5ab62", "S"],
  "aromatisch": [-.25, .4, "#93bd90", "FFW"], "warm-würzig": [.75, .75, "#dd7440", "W"], "blumig": [-.15, .4, "#f0a0c2", "B"], "fruchtig": [-.25, .45, "#f78d68", "R"],
  "ambriert": [.7, .7, "#e3a045", "SWH"], "frisch-würzig": [-.3, .4, "#86c9a4", "FW"], "weißblumig": [-.05, .55, "#f5e6cc", "B"], "moschusartig": [.1, .4, "#dcd2da", "BH"],
  "Vanille": [.75, .7, "#f3d596", "S"], "frisch": [-.8, .2, "#97d8ec", "F"], "grün": [-.5, .3, "#93d072", "F"], "Rose": [.05, .5, "#e56b93", "B"],
  "erdig": [.3, .55, "#a08463", "H"], "Patchouli": [.5, .65, "#94705a", "HHW"], "Leder": [.65, .8, "#96634a", "HHW"], "balsamisch": [.7, .7, "#c68350", "SH"],
  "Oud": [.75, .95, "#7a544d", "HHW"], "animalisch": [.6, .85, "#8a6558", "WH"], "aquatisch": [-.9, .2, "#6ac2e4", "F"], "Lavendel": [-.2, .4, "#b0a4e8", "FFW"],
  "sanft-würzig": [.45, .5, "#e2a67a", "W"], "Iris": [.1, .45, "#c1b0e4", "B"], "gelbblumig": [0, .5, "#f6d062", "B"], "Veilchen": [0, .4, "#a692e0", "B"],
  "kräuterig": [-.35, .4, "#9fba7a", "FFW"], "tropisch": [-.7, .45, "#ffbf5c", "R"], "ozonisch": [-.85, .2, "#b2e2f4", "F"], "rauchig": [.65, .85, "#958c84", "WH"],
  "moosig": [.2, .6, "#849a69", "H"], "cremig": [.4, .5, "#f5e2c8", "S"], "marin": [-.9, .3, "#52add4", "F"], "Tuberose": [.2, .75, "#f3dce1", "B"],
  "Zimt": [.85, .8, "#cb6a42", "W"], "Karamell": [.85, .8, "#d99548", "S"], "Tabak": [.8, .8, "#a87446", "WWH"], "Honig": [.65, .75, "#edb341", "S"],
  "Kokos": [-.45, .5, "#f7ecdc", "SR"], "Mandel": [.6, .6, "#e3c39a", "S"], "aldehydisch": [-.3, .5, "#dbe6ee", "FB"], "nussig": [.6, .6, "#c79c70", "SH"],
  "Kaffee": [.75, .75, "#8a6247", "SW"], "salzig": [-.7, .3, "#a6d2d8", "F"], "Kakao": [.85, .8, "#8c5c48", "S"], "Kirsche": [.4, .7, "#d4506c", "RRS"],
  "Schokolade": [.9, .85, "#805443", "S"], "Anis": [.4, .6, "#a9b999", "W"], "metallisch": [-.3, .4, "#b6c0c9", "F"], "Rum": [.7, .8, "#b57440", "SW"],
  "Nadelholz": [.1, .5, "#74a078", "HF"], "mineralisch": [-.4, .3, "#bcc6c8", "FH"], "seifig": [-.5, .25, "#d3e6f0", "FB"], "Whiskey": [.8, .85, "#b8793c", "WSH"],
  "Kampfer": [-.2, .5, "#a5d2c4", "FW"], "sauer": [-.6, .35, "#e6e05c", "RF"], "cannabis": [-.1, .6, "#8faa66", "FH"], "Bienenwachs": [.5, .6, "#ecc866", "S"],
  "herzhaft": [.4, .6, "#b89870", "W"], "Champagner": [-.4, .35, "#f3e4b0", "RF"], "Wein": [.4, .6, "#a8455e", "R"], "Gourmand": [.8, .75, "#dba06c", "S"],
};
// Noten → Duftrichtung, für Einträge ohne Duftrichtungen (z. B. selbst eingetragene)
const NOTE_HINTS = [
  [/zitron|bergamot|grapefruit|orange(?!nbl)|mandarin|limette|zitrus|tangerine|petitgrain|neroli|yuzu/, "zitrisch"], [/meer|wasser|aqua|algen/, "aquatisch"], [/salz/, "salzig"], [/minze|gruner tee|\btee\b|gurke/, "frisch"],
  [/grun|galbanum|gras|blatt(?!schok)/, "grün"], [/lavendel/, "Lavendel"], [/salbei|rosmarin|basilikum|thymian|wacholder|beifuss/, "aromatisch"], [/ingwer|kardamom|rosa pfeffer|koriander/, "frisch-würzig"],
  [/zimt/, "Zimt"], [/pfeffer|muskat(?!eller)|nelke|safran|gewurz|wurzig|kummel/, "warm-würzig"], [/tabak/, "Tabak"], [/leder/, "Leder"], [/\boud\b|adlerholz/, "Oud"], [/weihrauch|olibanum|rauch|birke/, "rauchig"],
  [/vanill|tonka/, "Vanille"], [/karamell|praline|toffee/, "Karamell"], [/kakao|schoko/, "Schokolade"], [/honig/, "Honig"], [/kaffee/, "Kaffee"], [/\brum\b|cognac|whisk/, "Rum"], [/kokos/, "Kokos"], [/mandel/, "Mandel"], [/zucker/, "süß"],
  [/amber|labdanum|benzoe|myrrhe|harz|ambroxan/, "ambriert"], [/patchouli/, "Patchouli"], [/moos/, "moosig"], [/vetiver|erd/, "erdig"], [/zeder|sandel|holz|kaschmir|cashmeran|zypresse/, "holzig"], [/moschus|ambrette/, "moschusartig"],
  [/veilchen/, "Veilchen"], [/iris/, "Iris"], [/tuberose/, "Tuberose"], [/jasmin|orangenblut|maiglock|gardenie|lilie/, "weißblumig"], [/ylang|mimose|frangipani/, "gelbblumig"], [/rose/, "Rose"], [/blum|blute|pfingst|freesie|magnolie|orchidee|geranie|flieder|heliotrop/, "blumig"],
  [/kirsch/, "Kirsche"], [/ananas|mango|maracuja|litschi|papaya/, "tropisch"], [/apfel|birne|pfirsich|beere|cassis|pflaume|himbeer|erdbeer|melone|frucht|aprikose|feige/, "fruchtig"],
];
const plain = s => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
function accordsOf(p) {
  const own = (p.accords || []).filter(a => A[a]);
  if (own.length) return own;
  const score = {};
  [[p.top, 1], [p.heart, 1.2], [p.base, 1.4]].forEach(([list, w]) => (list || []).forEach(n => { const t = plain(n), hit = NOTE_HINTS.find(([re]) => re.test(t)); if (hit) score[hit[1]] = (score[hit[1]] || 0) + w; }));
  return Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
}
const POS = [1, .8, .6, .45, .35, .25];   // die erste Duftrichtung prägt am stärksten
const NEUTRAL = ["#d9d9de", "#e6e6ea", "#cfcfd6"];
export function profileOf(p) {
  const list = accordsOf(p), axes = [0, 0, 0, 0, 0, 0];
  if (!list.length) return { known: false, axes, heat: 0, strength: .5, colors: NEUTRAL, accords: [] };
  let heat = 0, strength = 0, sum = 0;
  list.forEach((a, i) => { const [h, s, , fam] = A[a], w = POS[i] ?? .2; heat += h * w; strength += s * w; sum += w; for (const c of fam) axes[AX[c]] += w / fam.length; });
  const colors = list.slice(0, 3).map(a => A[a][2]);
  while (colors.length < 3) colors.push(colors[0]);
  return { known: true, axes: axes.map(x => x / sum), heat: heat / sum, strength: strength / sum, colors, accords: list };
}
const cos = (a, b) => { let d = 0, x = 0, y = 0; a.forEach((v, i) => { d += v * b[i]; x += v * v; y += b[i] * b[i]; }); return x && y ? d / Math.sqrt(x * y) : 0; };

// ---------- Tragen ----------
export const logOf = p => p.log?.length ? p.log : p.lastWorn ? [{ t: p.lastWorn }] : [];
/** Zähler von Hand gesetzt: das Tagebuch behält höchstens so viele Einträge, die neuesten zuerst */
export function setWorn(p, n) {
  const log = logOf(p); p.worn = n; if (log.length <= n) return;
  p.log = log.slice(log.length - n); p.lastWorn = p.log.at(-1)?.t ?? null; if (!p.log.length) delete p.log;
}
const lastOf = p => Math.max(0, +(p.lastWorn || 0), ...logOf(p).map(e => e.t));

// ---------- Vorliebe ----------
export function communityRating(p) {
  if (p.votes) return { rating: p.rating, votes: p.votes };
  const m = (p.description || "").match(/mit (\d,\d+) von 5 bewertet \(([\d.]+) Stimmen/);
  return m ? { rating: +m[1].replace(",", "."), votes: +m[2].replace(/\./g, "") } : null;
}
function liking(p, ctx, maxWorn) {
  const parts = [[.5, .5]]; let text = "";
  const fb = (p.log || []).filter(e => e.v != null);
  if (fb.length) {
    let s = 0, n = 0;
    fb.forEach(e => { const near = (ctx.temp != null && e.c != null && Math.abs(e.c - ctx.temp) <= 6) || e.o === ctx.occ; const w = near ? 1 : .4; s += w * e.v; n += w; });
    const v = s / n; parts.push([.5 + v / 2, Math.min(4, 1.5 + n)]);
    if (v > .3) text = "Kam bei dir zuletzt gut an"; else if (v < -.3) text = "Hat dir zuletzt nicht so gefallen";
  }
  if (p.stars) { parts.push([(p.stars - 1) / 4, 3]); text = `Von dir mit ${p.stars} von 5 Sternen bewertet`; }
  if (p.duels) { const v = 1 / (1 + 10 ** ((1000 - (p.elo || 1000)) / 160)); parts.push([v, Math.min(2.5, .6 + p.duels * .3)]); if (!text) text = v > .55 ? "Gewinnt oft im Duell" : v < .45 ? "Verliert eher im Duell" : "Im Duell im Mittelfeld"; }
  if (maxWorn >= 5 && p.worn) parts.push([p.worn / maxWorn, 1]);      // nie getragen heißt noch nicht „mag ich nicht“
  const c = communityRating(p);
  if (c) { const v = .5 + (clamp((c.rating - 3.2) / 1.3) - .5) * (c.votes / (c.votes + 200)); parts.push([v, 1]); if (!text) text = `Auf Fragrantica ${c.rating.toFixed(1).replace(".", ",")} von 5`; }
  return { value: parts.reduce((s, [v, w]) => s + v * w, 0) / parts.reduce((s, x) => s + x[1], 0), text: text || (maxWorn >= 5 && p.worn / maxWorn > .6 ? "Trägst du besonders oft" : "Noch nicht von dir bewertet"), open: !text && !(maxWorn >= 5 && p.worn / maxWorn > .6) };
}

// ---------- Empfehlung ----------
export const OCCASIONS = {
  alltag: { label: "Alltag", ideal: .42, axes: [.9, .5, .5, .3, .3, .7] },
  arbeit: { label: "Arbeit", ideal: .32, axes: [1, .5, .3, 0, .2, .6] },
  date: { label: "Date", ideal: .68, evening: true, axes: [.1, .5, .4, 1, .9, .6] },
  ausgehen: { label: "Ausgehen", ideal: .8, evening: true, axes: [.2, .3, .7, 1, .8, .4] },
  sport: { label: "Sport", ideal: .2, axes: [1, .2, .4, 0, 0, .1] },
};
const WEIGHTS = { klima: .36, anlass: .2, zeit: .1, abwechslung: .17, vorliebe: .17 };
const TYPICAL = [2, 3, 6, 10, 14, 17, 19, 19, 15, 11, 6, 3];   // Monatsmittel in Deutschland, falls kein Wetter bekannt ist
// Jenseits der Wohlfühltemperatur zählt nur die „falsche“ Seite: Frost schadet einem warmen Duft kaum, Hitze schon
const tempFit = (heat, t) => { let d = t - (17 - heat * 12); if (d * heat < 0) d *= 1 - .7 * Math.min(1, Math.abs(heat) * 1.5); return Math.exp(-((d / 11) ** 2)); };
function seasonFit(p, s) {
  const list = p.seasons || [];
  if (list.includes(s)) return 1;
  if (!list.length || list.includes("Ganzjährig")) return .7;
  const i = SEASONS.indexOf(s);
  return list.some(x => { const d = Math.abs(SEASONS.indexOf(x) - i); return d === 1 || d === 3; }) ? .45 : .1;
}
function climate(p, prof, now, temp) {
  const s = seasonOf(now), sf = seasonFit(p, s), char = prof.heat > .4 ? "Warm" : prof.heat < -.3 ? "Frisch" : "Ausgewogen";
  if (!prof.known) return { value: temp != null ? .3 + sf * .4 : sf * .8, text: p.seasons?.includes(s) ? `Passt zur Jahreszeit (${s})` : "Duftrichtung unbekannt, daher vorsichtig bewertet", open: !p.seasons?.includes(s) };
  if (temp != null) {
    const value = .65 * tempFit(prof.heat, temp) + .35 * sf, heavy = temp > 17 - prof.heat * 12;
    return { value, text: value >= .7 ? `${char}, passt gut zu ${deg(temp)}` : value >= .45 ? `${char}, geht bei ${deg(temp)}` : `${char}, bei ${deg(temp)} eher zu ${heavy ? "schwer" : "leicht"}` };
  }
  const value = .7 * sf + .3 * tempFit(prof.heat, TYPICAL[now.getMonth()]);
  return { value, text: value >= .6 ? `${char}, passt zur Jahreszeit (${s})` : `${char}, eher etwas für ${(p.seasons || []).join(" und ") || "eine andere Jahreszeit"}` };
}
function occasion(prof, occ) {
  const o = OCCASIONS[occ];
  if (!prof.known) return { value: .5, text: `Für ${o.label} schwer einzuschätzen`, open: true };
  const v = clamp(.55 * prof.axes.reduce((s, x, i) => s + x * o.axes[i], 0) + .45 * (1 - Math.min(1, Math.abs(prof.strength - o.ideal) / .6)));
  return { value: v, text: v >= .65 ? `Gute Wahl für ${o.label}` : v >= .45 ? `Geht für ${o.label}` : `Für ${o.label} eher ${prof.strength > o.ideal ? "zu kräftig" : "zu zurückhaltend"}` };
}
function daytime(p, prof, now, occ) {
  const evening = OCCASIONS[occ].evening || now.getHours() >= 17 || now.getHours() < 5;
  const kind = p.daytime || (prof.known ? prof.heat + prof.strength > 1.1 ? "Nacht" : prof.heat + prof.strength < 0 ? "Tag" : "Tag & Nacht" : "");
  if (!kind) return { value: .6, text: "Tageszeit nicht hinterlegt", open: true };
  if (kind === "Tag & Nacht") return { value: .8, text: "Geht tagsüber und abends" };
  return (kind === "Nacht") === evening ? { value: 1, text: evening ? "Passt zum Abend" : "Passt in den Tag" } : { value: .25, text: evening ? "Eher ein Duft für tagsüber" : "Eher ein Duft für abends" };
}
function variety(p, prof, now, recent) {
  const last = lastOf(p);
  if (!last && !p.worn) return { value: .92, text: "Noch nie getragen" };
  if (!last) return { value: .75, text: "Letztes Tragen nicht vermerkt", open: true };
  const d = Math.max(0, dayDiff(now, last));
  let value = 1 - Math.exp(-d / 6), text = d <= 0 ? "Heute schon getragen" : d === 1 ? "Gestern erst getragen" : `Zuletzt vor ${d} Tagen getragen`;
  if (recent && recent.p !== p && prof.known && recent.prof.known && cos(prof.axes, recent.prof.axes) > .97) { value *= .59; if (d > 6) text = `Riecht ähnlich wie ${recent.p.fake || recent.p.name} von gestern`; }
  return { value, text };
}
/** ctx: { now: Date, temp?: °C, occ?: Schlüssel aus OCCASIONS, skip?: ids } → beste zuerst */
export function recommend(items, ctx) {
  const now = ctx.now || new Date(), occ = OCCASIONS[ctx.occ] ? ctx.occ : "alltag", skip = new Set(ctx.skip || []), today = dayKey(now);
  const wornOn = (p, key) => logOf(p).some(e => dayKey(e.t) === key);
  const active = items.filter(p => !p.empty), maxWorn = Math.max(0, ...active.map(p => p.worn || 0));
  const y = items.find(p => wornOn(p, dayKey(+now - DAY))), recent = y && { p: y, prof: profileOf(y) };
  return active.filter(p => !skip.has(p.id) && !wornOn(p, today) && !(p.lastWorn && dayKey(p.lastWorn) === today)).map(p => {
    const prof = profileOf(p);
    const f = { klima: climate(p, prof, now, ctx.temp ?? null), anlass: occasion(prof, occ), zeit: daytime(p, prof, now, occ), abwechslung: variety(p, prof, now, recent), vorliebe: liking(p, { temp: ctx.temp ?? null, occ }, maxWorn) };
    const label = { klima: ctx.temp != null ? "Wetter" : "Jahreszeit", anlass: "Anlass", zeit: "Tageszeit", abwechslung: "Abwechslung", vorliebe: "Dein Geschmack" };
    const factors = Object.entries(f).map(([key, x]) => ({ key, label: label[key], weight: WEIGHTS[key], value: clamp(x.value), text: x.text, open: !!x.open }));
    const raw = factors.reduce((s, x) => s + x.weight * x.value, 0);
    return { p, raw, score: Math.round(raw * 100), factors };
  }).sort((a, b) => b.raw - a.raw || a.p.id - b.p.id);
}
/** Die stärksten Gründe; ein deutlicher Nachteil wird mit genannt. Unbekanntes (open) zählt nicht als Grund */
export function reasonsOf(r, n = 3) {
  const f = r.factors.filter(x => !x.open);
  const good = f.filter(x => x.value >= .6).sort((a, b) => b.weight * b.value - a.weight * a.value).map(x => ({ ...x, good: true }));
  const bad = f.filter(x => x.value < .4).sort((a, b) => a.value * a.weight - b.value * b.weight).slice(0, n > 1 || !good.length ? 1 : 0).map(x => ({ ...x, good: false }));
  return [...good.slice(0, n - bad.length), ...bad];
}
/** Hat man den Duft schon, als Original oder unter dem Namen des Dupes? */
export const owns = (items, d) => items.some(p => p.fragranticaId === d.id || (p.fake && d.name && [nk(d.name), nk(d.brand + d.name)].includes(nk(p.fake))));

// ---------- Duell ----------
export function elo(win, lose) { const d = Math.round(32 * (1 - 1 / (1 + 10 ** ((lose - win) / 400)))); return [win + d, lose - d]; }
export function pickDuel(items, rnd = Math.random) {
  if (items.length < 2) return null;
  const n = p => p.duels || 0, min = Math.min(...items.map(n)), pool = items.filter(p => n(p) === min), a = pool[Math.floor(rnd() * pool.length)];
  const near = items.filter(p => p !== a).sort((x, y) => Math.abs((x.elo || 1000) - (a.elo || 1000)) + n(x) * 4 - Math.abs((y.elo || 1000) - (a.elo || 1000)) - n(y) * 4).slice(0, 4);
  return [a, near[Math.floor(rnd() * near.length)]];
}

// ---------- Flasche ----------
export const ML_PER_SPRAY = .1;
export function levelOf(p) {
  if (!p.size) return null;
  const perWear = (p.sprays || 4) * ML_PER_SPRAY, base = p.fill || { pct: 100, worn: 0 };
  const ml = clamp(p.size * base.pct / 100 - Math.max(0, p.worn - base.worn) * perWear, 0, p.size);
  return { pct: Math.round(ml / p.size * 100), ml, wearsLeft: Math.floor(ml / perWear + 1e-9) };
}
export const costPerWear = p => p.price > 0 && p.worn > 0 ? p.price * (p.bought || 1) / p.worn : null;

// ---------- Tagebuch ----------
export function diary(items) {
  const m = new Map();
  items.forEach(p => logOf(p).forEach(e => { const k = dayKey(e.t); if (!m.has(k)) m.set(k, []); m.get(k).push({ p, e }); }));
  m.forEach(list => list.sort((a, b) => a.e.t - b.e.t));
  return m;
}
export function streak(items, now = new Date()) {
  const days = diary(items), at = n => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return days.has(dayKey(d)); };
  let i = at(0) ? 0 : 1, n = 0;
  while (at(i)) { n++; i++; }
  return n;
}

// ---------- Layering ----------
const notes = p => [...new Set([...(p.top || []), ...(p.heart || []), ...(p.base || [])])];
export function layer(a, b) {
  const pa = profileOf(a), pb = profileOf(b), kb = new Set(notes(b).map(nk));
  const [first, second] = pa.strength >= pb.strength ? [a, b] : [b, a];
  const shared = notes(a).filter(n => kb.has(nk(n)));
  const bridge = Math.min(1, shared.length / 3), contrast = 1 - Math.abs(cos(pa.axes, pb.axes) - .5) / .5, balance = clamp(1 - Math.abs(Math.abs(pa.strength - pb.strength) - .25) / .5);
  const heavy = pa.strength > .75 && pb.strength > .75 ? .2 : 0;
  const x = clamp(.42 * bridge + .36 * contrast + .22 * balance - heavy);
  return { first, second, shared, score: Math.round(30 + 68 * x), heavy: heavy > 0 };
}
/** Der beste Layering-Partner für einen Duft */
export function partnerOf(items, p) {
  if (!profileOf(p).known) return null;
  const l = items.filter(x => x !== p && !x.empty && profileOf(x).known).map(x => layer(p, x)).sort((a, b) => b.score - a.score)[0];
  return l ? { ...l, other: l.first === p ? l.second : l.first } : null;
}
export function bestLayers(items, n = 3) {
  const act = items.filter(p => !p.empty && profileOf(p).known), out = [];
  for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) out.push(layer(act[i], act[j]));
  return out.sort((a, b) => b.score - a.score).slice(0, n);
}

// ---------- Duft-DNA ----------
function percent(values) {   // gerundet, Summe genau 100
  const sum = values.reduce((a, b) => a + b, 0) || 1, raw = values.map(v => v / sum * 100), out = raw.map(Math.floor);
  let rest = 100 - out.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest-- > 0) out[i]++; });
  return out;
}
export function dna(items) {
  const known = items.map(p => ({ p, prof: profileOf(p), w: 1 + Math.log2(1 + (p.worn || 0)) })).filter(x => x.prof.known);
  if (!known.length) return null;
  const axes = [0, 0, 0, 0, 0, 0], acc = {}, cnt = new Map();
  known.forEach(({ prof, w }) => { prof.axes.forEach((v, i) => axes[i] += v * w); prof.accords.forEach((a, i) => acc[a] = (acc[a] || 0) + (POS[i] ?? .2) * w); });
  items.forEach(p => notes(p).forEach(n => { const k = nk(n); if (!k) return; const e = cnt.get(k) || { name: n, count: 0 }; e.count++; cnt.set(k, e); }));
  const pct = percent(axes), total = Object.values(acc).reduce((a, b) => a + b, 0), act = items.filter(p => !p.empty);
  const fit = s => { const now = new Date(2026, SEASONS.indexOf(s) * 3 + 3, 15); return Math.max(0, ...act.map(p => climate(p, profileOf(p), now, null).value)); };
  const list = AXES.map((name, i) => ({ name, pct: pct[i] })), top = [...list].sort((a, b) => b.pct - a.pct);
  return {
    axes: list, type: [top[0], top[1]].filter(a => a.pct > 0).map(a => a.name.toLowerCase()).join(" und "),
    accords: Object.entries(acc).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, v]) => ({ name, share: v / total, color: A[name][2] })),
    notes: [...cnt.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "de")).slice(0, 8),
    missing: SEASONS.filter(s => fit(s) < .55),
  };
}

// ---------- Rückblick ----------
export function recap(items, year) {
  const inYear = t => new Date(t).getFullYear() === year;
  const n = new Map(items.map(p => [p, logOf(p).filter(e => inYear(e.t)).length])), logged = [...n.values()].reduce((a, b) => a + b, 0);
  const topBasis = logged >= 10 ? "jahr" : "gesamt", val = p => topBasis === "jahr" ? n.get(p) : p.worn || 0;
  return {
    year, logged, topBasis, total: items.reduce((s, p) => s + (p.worn || 0), 0), added: items.filter(p => inYear(p.id)).length, count: items.length,
    top: items.filter(p => val(p) > 0).sort((a, b) => val(b) - val(a)).slice(0, 3).map(p => ({ p, n: val(p) })), dna: dna(items),
    days: [...diary(items).keys()].filter(k => k.startsWith(year + "-")).length,
  };
}

// ---------- Sync ----------
const J = JSON.stringify;
/** Vergleicht mit dem letzten Stand und merkt sich, was wann geändert oder gelöscht wurde */
export function stampChanges(before, items, del, now = Date.now()) {
  const old = new Map(JSON.parse(before || "[]").map(p => [p.id, J(p)]));
  items.forEach(p => { if (old.get(p.id) !== J(p)) p.u = now; old.delete(p.id); delete del[p.id]; });
  old.forEach((_, id) => { del[id] = now; });
}
function mergeList(a, b, da, db, preferB) {
  const del = { ...da }; for (const k in db) del[k] = Math.max(del[k] || 0, db[k]);
  const m = new Map((a || []).map(p => [p.id, p]));
  (b || []).forEach(p => { const x = m.get(p.id), d = (p.u || 0) - (x?.u || 0); if (!x || d > 0 || (d === 0 && preferB(p, x))) m.set(p.id, p); });
  const list = [...m.values()].filter(p => { if (!(p.id in del)) return true; if ((p.u || 0) > del[p.id]) { delete del[p.id]; return true; } return false; });
  return [list, del];
}
export function mergeSync(a, b) {
  const ta = a.updatedAt || 0, tb = b.updatedAt || 0, preferB = (x, y) => tb !== ta ? tb > ta : J(x) > J(y);
  const [items, del] = mergeList(a.items, b.items, a.del, b.del, preferB), [wish, wdel] = mergeList(a.wish, b.wish, a.wdel, b.wdel, preferB);
  return { items, del, wish, wdel, imgChoice: tb > ta ? { ...a.imgChoice, ...b.imgChoice } : { ...b.imgChoice, ...a.imgChoice }, updatedAt: Math.max(ta, tb) };
}
/** Erstes Verbinden: beide Sammlungen zusammenführen, denselben Duft nicht doppelt führen */
export function connectMerge(local, remote) {
  const key = p => [p.brand, p.name, p.fake].map(nk).join("|"), taken = new Map((remote.items || []).map(p => [key(p), p])), ids = new Set((remote.items || []).map(p => p.id)), replaced = new Map();
  const items = (local.items || []).filter(p => {
    const r = taken.get(key(p)); if (ids.has(p.id) || !r) return true;
    const log = [...new Map([...(r.log || []), ...(p.log || [])].map(e => [e.t, e])).values()].sort((x, y) => x.t - y.t);
    replaced.set(r.id, { ...p, ...r, worn: Math.max(p.worn || 0, r.worn || 0, log.length), lastWorn: Math.max(p.lastWorn || 0, r.lastWorn || 0) || null, ...(log.length ? { log } : {}), u: Math.max(p.u || 0, r.u || 0) + 1 });
    return false;
  });
  return mergeSync({ ...local, items }, { ...remote, items: (remote.items || []).map(p => replaced.get(p.id) || p) });
}
