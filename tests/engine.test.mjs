import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../engine.js";

const DAY = 864e5;
const WINTER = new Date(2026, 0, 15, 20, 0), SUMMER = new Date(2026, 6, 15, 13, 0);
const P = (id, o = {}) => ({ id, brand: "B", name: "N" + id, fake: "", top: [], heart: [], base: [], accords: [], seasons: [], daytime: "", worn: 0, lastWorn: null, ...o });
const warm = (id, o) => P(id, { accords: ["warm-würzig", "Vanille", "Tabak", "Honig"], seasons: ["Herbst", "Winter"], daytime: "Nacht", ...o });
const fresh = (id, o) => P(id, { accords: ["zitrisch", "aquatisch", "frisch"], seasons: ["Sommer"], daytime: "Tag", ...o });
const ids = r => r.map(x => x.p.id);

// ---------- Duftprofil ----------
test("Duftprofil: warme und frische Düfte liegen auf verschiedenen Seiten", () => {
  assert.ok(E.profileOf(warm(1)).heat > .5);
  assert.ok(E.profileOf(fresh(2)).heat < -.5);
  assert.ok(E.profileOf(warm(1)).strength > E.profileOf(fresh(2)).strength);
});
test("Duftprofil: Anteile ergeben zusammen 1", () => {
  assert.ok(Math.abs(E.profileOf(warm(1)).axes.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});
test("Duftprofil: ohne Duftrichtungen helfen die Noten", () => {
  const p = E.profileOf(P(1, { top: ["Zitrone", "Bergamotte"], heart: ["Meeresnoten"] }));
  assert.ok(p.known); assert.ok(p.heat < -.4);
});
test("Duftprofil: ganz ohne Angaben bleibt es neutral statt zu raten", () => {
  const p = E.profileOf(P(1)); assert.equal(p.known, false); assert.equal(p.heat, 0);
});

// ---------- Empfehlung ----------
test("Empfehlung: kalter Winterabend → warm, heißer Sommertag → frisch", () => {
  const items = [warm(1), fresh(2)];
  assert.equal(ids(E.recommend(items, { now: WINTER, temp: 1 }))[0], 1);
  assert.equal(ids(E.recommend(items, { now: SUMMER, temp: 30 }))[0], 2);
});
test("Empfehlung: echtes Wetter schlägt den Kalender", () => {
  const items = [warm(1), fresh(2)], maerz = new Date(2026, 3, 10, 13, 0);
  assert.equal(ids(E.recommend(items, { now: maerz, temp: 29 }))[0], 2);
  assert.equal(ids(E.recommend(items, { now: maerz, temp: -3 }))[0], 1);
});
test("Empfehlung: gestern getragen rutscht hinter einen gleichwertigen Duft", () => {
  const items = [warm(1, { worn: 3, lastWorn: WINTER - DAY }), warm(2, { worn: 3, lastWorn: WINTER - 20 * DAY })];
  assert.equal(ids(E.recommend(items, { now: WINTER, temp: 2 }))[0], 2);
});
test("Empfehlung: leere und für heute abgelehnte Düfte fehlen", () => {
  const items = [warm(1, { empty: 1 }), warm(2), warm(3)];
  assert.deepEqual(ids(E.recommend(items, { now: WINTER, skip: [3] })), [2]);
});
test("Empfehlung: heute schon getragene Düfte fehlen", () => {
  assert.deepEqual(ids(E.recommend([warm(1, { lastWorn: +WINTER - 3600e3, worn: 1 }), warm(2)], { now: WINTER })), [2]);
});
test("Empfehlung: der Anlass verändert die Reihenfolge", () => {
  const april = new Date(2026, 3, 20, 14, 0), items = [warm(1, { seasons: ["Frühling"], daytime: "Tag & Nacht" }), fresh(2, { seasons: ["Frühling"], daytime: "Tag & Nacht" })];
  assert.equal(ids(E.recommend(items, { now: april, temp: 13, occ: "sport" }))[0], 2);
  assert.equal(ids(E.recommend(items, { now: april, temp: 13, occ: "date" }))[0], 1);
});
test("Empfehlung: eigene Sterne entscheiden bei sonst gleichen Düften", () => {
  assert.equal(ids(E.recommend([warm(1, { stars: 2 }), warm(2, { stars: 5 })], { now: WINTER }))[0], 2);
});
test("Empfehlung: Rückmeldung bei ähnlichem Wetter wirkt", () => {
  const log = v => [{ t: WINTER - 40 * DAY, c: 3, o: "alltag", v }];
  const base = { worn: 1, lastWorn: WINTER - 40 * DAY };
  const r = E.recommend([warm(1, { ...base, log: log(-1) }), warm(2, { ...base, log: log(1) })], { now: WINTER, temp: 2 });
  assert.equal(r[0].p.id, 2); assert.ok(r[0].score - r[1].score >= 5);
});
test("Empfehlung: Punkte sind ganze Zahlen von 0 bis 100 und nachrechenbar", () => {
  for (const r of E.recommend([warm(1), fresh(2), P(3)], { now: WINTER, temp: 5 })) {
    assert.ok(Number.isInteger(r.score) && r.score >= 0 && r.score <= 100);
    assert.equal(r.factors.length, 5);
    assert.ok(Math.abs(r.factors.reduce((s, f) => s + f.weight, 0) - 1) < 1e-9);
    r.factors.forEach(f => assert.ok(f.value >= 0 && f.value <= 1 && f.text));
  }
});
test("Empfehlung: Grade stehen nur in der Begründung, wenn das Wetter bekannt ist", () => {
  const txt = c => E.recommend([warm(1)], c)[0].factors.map(f => f.text).join(" ");
  assert.match(txt({ now: WINTER, temp: 4 }), /4\s°C/);
  assert.doesNotMatch(txt({ now: WINTER }), /°C/);
});

// ---------- Vorliebe ----------
test("Bewertung aus der Beschreibung älterer Einträge wird gelesen", () => {
  assert.deepEqual(E.communityRating({ description: "Herrenduft, auf Fragrantica mit 4,35 von 5 bewertet (12.345 Stimmen)." }), { rating: 4.35, votes: 12345 });
  assert.equal(E.communityRating({ description: "Eigener Text" }), null);
});
test("Duell: Sieger steigt, Verlierer fällt um denselben Betrag", () => {
  const [a, b] = E.elo(1000, 1000);
  assert.ok(a > 1000 && b < 1000); assert.equal(a + b, 2000);
  assert.ok(E.elo(1200, 1000)[0] - 1200 < a - 1000, "Favoritensieg zählt weniger");
});
test("Duell: Paarung nimmt zwei verschiedene, selten verglichene Düfte", () => {
  const items = [P(1, { duels: 9 }), P(2, { duels: 9 }), P(3), P(4)];
  for (let i = 0; i < 20; i++) { const [a, b] = E.pickDuel(items); assert.notEqual(a.id, b.id); assert.ok([3, 4].includes(a.id)); }
  assert.equal(E.pickDuel([P(1)]), null);
});

// ---------- Flasche ----------
test("Füllstand sinkt mit jedem Tragen und bleibt bei 0 stehen", () => {
  const p = P(1, { size: 50, sprays: 5, worn: 10 });
  assert.equal(E.levelOf(p).pct, 90);                      // 10 × 0,5 ml = 5 ml
  assert.equal(E.levelOf(p).wearsLeft, 90);
  assert.equal(E.levelOf({ ...p, worn: 999 }).pct, 0);
  assert.equal(E.levelOf(P(2)), null);
});
test("Füllstand: Korrektur von Hand gilt ab dem Zeitpunkt der Korrektur", () => {
  assert.equal(E.levelOf(P(1, { size: 100, sprays: 10, worn: 30, fill: { pct: 40, worn: 20 } })).pct, 30);
});
test("Kosten pro Tragen", () => {
  assert.equal(E.costPerWear(P(1, { price: 60, worn: 12 })), 5);
  assert.equal(E.costPerWear(P(1, { price: 60 })), null);
  assert.equal(E.costPerWear(P(1, { price: 60, worn: 24, bought: 2 })), 5);
});

// ---------- Tagebuch ----------
test("Tagebuch ordnet Einträge dem richtigen Tag zu", () => {
  const t = +new Date(2026, 4, 3, 23, 50), m = E.diary([P(1, { log: [{ t }] }), P(2, { lastWorn: t, worn: 4 })]);
  assert.deepEqual(m.get("2026-05-03").map(x => x.p.id).sort(), [1, 2]);
});
test("Serie zählt zusammenhängende Tage, auch wenn heute noch offen ist", () => {
  const now = new Date(2026, 4, 10, 9, 0), t = n => ({ t: +now - n * DAY });
  assert.equal(E.streak([P(1, { log: [t(1), t(2)] }), P(2, { log: [t(3), t(5)] })], now), 3);
  assert.equal(E.streak([P(1, { log: [t(3)] })], now), 0);
});

// ---------- Layering ----------
test("Layering: der schwerere Duft kommt zuerst auf die Haut", () => {
  assert.equal(E.layer(fresh(2), warm(1)).first.id, 1);
});
test("Layering: gemeinsame Noten heben die Harmonie", () => {
  const a = warm(1, { base: ["Vanille", "Moschus"] });
  const shared = E.layer(a, P(2, { accords: ["fruchtig", "süß"], base: ["Vanille", "Moschus"] })), none = E.layer(a, P(3, { accords: ["fruchtig", "süß"], base: ["Eichenmoos"] }));
  assert.ok(shared.score > none.score); assert.deepEqual(shared.shared, ["Vanille", "Moschus"]);
});
test("Layering: beste Kombination nie aus leeren Flaschen oder doppelt", () => {
  const best = E.bestLayers([warm(1), fresh(2), warm(3, { empty: 1 })], 5);
  assert.equal(best.length, 1); assert.deepEqual([best[0].first.id, best[0].second.id].sort(), [1, 2]);
});

// ---------- Duft-DNA ----------
test("Duft-DNA: Anteile ergeben 100 und die Lücke ist die fehlende Jahreszeit", () => {
  const d = E.dna([warm(1, { base: ["Vanille"] }), warm(2, { base: ["Vanille", "Tabak"] })]);
  assert.equal(d.axes.reduce((s, a) => s + a.pct, 0), 100);
  assert.equal(d.notes[0].name, "Vanille"); assert.equal(d.notes[0].count, 2);
  assert.ok(d.missing.includes("Sommer")); assert.ok(!d.missing.includes("Winter"));
});
test("Duft-DNA: leere Sammlung liefert null", () => assert.equal(E.dna([]), null));

// ---------- Rückblick ----------
test("Rückblick zählt nur Einträge aus dem Jahr, nennt aber die Gesamtzahl getrennt", () => {
  const t = +new Date(2026, 5, 1), alt = +new Date(2025, 5, 1);
  const r = E.recap([warm(+new Date(2026, 1, 1), { worn: 9, log: [{ t }, { t: t + DAY }, { t: alt }] }), fresh(+new Date(2025, 1, 1), { worn: 20, log: [{ t: alt }] })], 2026);
  assert.equal(r.year, 2026); assert.equal(r.logged, 2); assert.equal(r.total, 29); assert.equal(r.added, 1);
  assert.equal(r.top[0].n, 20); assert.equal(r.topBasis, "gesamt");
});

// ---------- Sync ----------
test("Sync: Änderungen beider Geräte bleiben erhalten", () => {
  const a = { items: [{ id: 1, worn: 5, u: 200 }, { id: 2, worn: 1, u: 10 }], del: {}, wish: [], wdel: {}, imgChoice: { x: 1 }, updatedAt: 200 };
  const b = { items: [{ id: 1, worn: 3, u: 100 }, { id: 2, worn: 7, u: 300 }, { id: 3, u: 250 }], del: {}, wish: [{ id: 9, u: 1 }], wdel: {}, imgChoice: { y: 2 }, updatedAt: 300 };
  const m = E.mergeSync(a, b), by = Object.fromEntries(m.items.map(p => [p.id, p]));
  assert.equal(by[1].worn, 5); assert.equal(by[2].worn, 7); assert.ok(by[3]);
  assert.equal(m.wish.length, 1); assert.deepEqual(m.imgChoice, { x: 1, y: 2 });
});
test("Sync: Gelöschtes kommt nicht zurück, später Geändertes schon", () => {
  const a = { items: [], del: { 1: 500, 2: 100 } }, b = { items: [{ id: 1, u: 400 }, { id: 2, u: 200 }], del: {} };
  assert.deepEqual(E.mergeSync(a, b).items.map(p => p.id), [2]);
});
test("Sync: Reihenfolge der Geräte ändert das Ergebnis nicht", () => {
  const a = { items: [{ id: 1, u: 5, worn: 1 }, { id: 4, u: 2 }], del: { 3: 9 } }, b = { items: [{ id: 1, u: 6, worn: 2 }, { id: 3, u: 4 }], del: {} };
  const s = m => JSON.stringify(m.items.sort((x, y) => x.id - y.id));
  assert.equal(s(E.mergeSync(a, b)), s(E.mergeSync(b, a)));
});
test("Sync: stampChanges merkt sich Änderungen und Löschungen", () => {
  const before = JSON.stringify([{ id: 1, worn: 0 }, { id: 2, worn: 0 }]), items = [{ id: 1, worn: 1 }, { id: 3 }], del = {};
  E.stampChanges(before, items, del, 777);
  assert.equal(items[0].u, 777); assert.equal(items[1].u, 777); assert.deepEqual(del, { 2: 777 });
});
test("Sync: stampChanges lässt Unverändertes in Ruhe und hebt Löschungen wieder auf", () => {
  const items = [{ id: 1, worn: 0 }, { id: 2 }], del = { 2: 5 };
  E.stampChanges(JSON.stringify([{ id: 1, worn: 0 }]), items, del, 9);
  assert.equal(items[0].u, undefined); assert.equal(items[1].u, 9); assert.deepEqual(del, {});
});
test("Verbinden: derselbe Duft auf zwei Geräten erscheint danach nur einmal", () => {
  const m = E.connectMerge({ items: [{ id: 1, brand: "Dior", name: "Sauvage", fake: "", worn: 9, u: 1 }], del: {} }, { items: [{ id: 2, brand: "Dior", name: "Sauvage", fake: "", worn: 4, u: 1 }, { id: 3, brand: "Dior", name: "Sauvage", fake: "Dupe X", worn: 0 }], del: {} });
  assert.equal(m.items.length, 2); assert.equal(m.items.find(p => !p.fake).worn, 9);
});

// ---------- Begründungen ----------
test("Gründe: ist nur Platz für einen, steht dort ein Vorteil", () => {
  const [r] = E.recommend([warm(1, { worn: 4, lastWorn: SUMMER - 30 * DAY, daytime: "Nacht" })], { now: new Date(2026, 0, 15, 11, 0), temp: 2 });
  assert.equal(E.reasonsOf(r, 1)[0].good, true);
});
test("Gründe: Unbekanntes gilt nicht als Vorteil", () => {
  const [r] = E.recommend([P(1, { worn: 3 })], { now: WINTER, temp: 5 });
  assert.doesNotMatch(E.reasonsOf(r, 5).map(f => f.text).join(), /nicht vermerkt|nicht hinterlegt|schwer einzuschätzen|Noch nicht von dir|unbekannt/);
});
test("Gründe: ähnlich wie gestern ist kein Vorteil", () => {
  const items = [warm(1, { worn: 1, lastWorn: WINTER - DAY }), warm(2, { worn: 2, lastWorn: WINTER - 40 * DAY })];
  const r = E.recommend(items, { now: WINTER, temp: 3 }).find(x => x.p.id === 2);
  assert.match(r.factors.find(f => f.key === "abwechslung").text, /ähnlich wie N1/);
  assert.ok(!E.reasonsOf(r, 5).some(f => f.good && /ähnlich/.test(f.text)));
});
test("Entdecken: ein Dupe, das man schon hat, gilt als vorhanden", () => {
  const items = [P(1, { fake: "Détour Noir", fragranticaId: 7 })];
  assert.ok(E.owns(items, { id: 99, brand: "Al Haramain", name: "Detour Noir" }));
  assert.ok(E.owns(items, { id: 7, brand: "X", name: "Y" }));
  assert.ok(!E.owns(items, { id: 98, brand: "Al Haramain", name: "Detour Noir Intense" }));
  assert.ok(!E.owns([P(1)], { id: 98, brand: "A", name: "" }));
});
test("Empfehlung: dass ein neuer Duft noch nie getragen wurde, senkt den Geschmackswert nicht", () => {
  const items = [warm(1, { votes: 20000, rating: 3.86 }), warm(2, { worn: 20, lastWorn: WINTER - 30 * DAY })];
  const f = E.recommend(items, { now: WINTER, temp: 3 }).find(r => r.p.id === 1).factors.find(x => x.key === "vorliebe");
  assert.ok(f.value >= .45, String(f.value));
});
test("Layering-Partner: der beste andere Duft, leere und unbekannte zählen nicht", () => {
  const a = warm(1), items = [a, fresh(2, { empty: 1 }), P(3), warm(4), fresh(5)], m = E.partnerOf(items, a);
  assert.ok([4, 5].includes(m.other.id)); assert.equal(m.score, Math.max(E.layer(a, items[3]).score, E.layer(a, items[4]).score));
  assert.equal(E.partnerOf([a], a), null); assert.equal(E.partnerOf([P(3), a], P(3)), null);
});
test("Zähler von Hand ändern: Tagebuch und letztes Datum passen danach dazu", () => {
  const p = warm(1, { worn: 3, lastWorn: 300, log: [{ t: 100 }, { t: 200 }, { t: 300 }] });
  E.setWorn(p, 5); assert.equal(p.worn, 5); assert.equal(p.log.length, 3); assert.equal(p.lastWorn, 300);
  E.setWorn(p, 1); assert.deepEqual([p.worn, p.log.length, p.lastWorn], [1, 1, 300]);
  E.setWorn(p, 0); assert.deepEqual([p.worn, p.log, p.lastWorn], [0, undefined, null]);
  const old = warm(2, { worn: 4, lastWorn: 900 }); E.setWorn(old, 0); assert.equal(old.lastWorn, null); assert.equal(E.logOf(old).length, 0);
});
