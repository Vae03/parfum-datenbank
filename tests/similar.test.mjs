import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createIndex } from "../lib/similar.js";

const DATA = JSON.parse(fs.readFileSync(new URL("../data/perfumes.json", import.meta.url)));
const ix = createIndex(DATA);
const NAXOS = 30529, SAUVAGE = 31861;

test("Ähnliche Düfte: der Ausgangsduft und Ausgeschlossene fehlen", () => {
  const first = ix.find({ seeds: [{ id: NAXOS }], limit: 5 });
  assert.equal(first.length, 5); assert.ok(!first.some(x => x.id === NAXOS));
  assert.ok(!ix.find({ seeds: [{ id: NAXOS }], exclude: [first[0].id], limit: 5 }).some(x => x.id === first[0].id));
});
test("Ähnliche Düfte: absteigend sortiert, Prozent im gültigen Bereich, mit Begründung", () => {
  const r = ix.find({ seeds: [{ id: NAXOS }], limit: 12 });
  r.forEach((x, i) => { assert.ok(x.match > 0 && x.match <= 99); if (i) assert.ok(r[i - 1].match >= x.match); assert.ok(x.shared.length); assert.equal(x.seed, 0); });
});
test("Ähnliche Düfte: höchstens zwei je Marke", () => {
  const n = {}; ix.find({ seeds: [{ id: SAUVAGE }], limit: 20 }).forEach(x => n[x.brand] = (n[x.brand] || 0) + 1);
  assert.ok(Math.max(...Object.values(n)) <= 2);
});
test("Für dich: jeder Treffer nennt den Duft aus der Sammlung, zu dem er passt", () => {
  const r = ix.find({ seeds: [{ id: NAXOS, w: 3 }, { id: SAUVAGE, w: 1 }], limit: 20 });
  assert.ok(r.every(x => x.seed === 0 || x.seed === 1)); assert.ok(new Set(r.map(x => x.seed)).size === 2, "beide Vorlieben kommen vor");
});
test("Filter nach Jahreszeit", () => {
  assert.ok(ix.find({ seeds: [{ id: NAXOS }], season: "Sommer", limit: 10 }).every(x => x.seasons.includes("Sommer")));
});
test("Selbst eingetragene Düfte funktionieren über Noten und Duftrichtungen", () => {
  const r = ix.find({ seeds: [{ accords: [], notes: ["Tabak", "Vanille", "Honig"] }], limit: 5 });
  assert.equal(r.length, 5); assert.ok(r[0].shared.length >= 2);
});
test("Ohne verwertbare Angaben kommt eine leere Liste", () => {
  assert.deepEqual(ix.find({ seeds: [{ id: 999999999 }, { notes: ["Quatschnote"] }], limit: 5 }), []);
});
test("Schnell genug für 60 Düfte", () => {
  const seeds = DATA.slice(0, 60).map(r => ({ id: r[0] })), t = performance.now(); ix.find({ seeds, limit: 24 });
  assert.ok(performance.now() - t < 1500);
});
test("Für dich: die ersten Vorschläge gehen von verschiedenen Düften aus", () => {
  const seeds = [["Xerjoff", "Naxos"], ["Dior", "Sauvage"], ["Giorgio Armani", "Acqua di Gio"], ["Creed", "Aventus"]].map(([b, n]) => ({ id: DATA.filter(r => r[1] === b && r[2].includes(n)).sort((x, y) => y[10] - x[10])[0][0], w: 1 }));
  const first = ix.find({ seeds, limit: 20 }).slice(0, 4).map(d => d.seed);
  assert.equal(new Set(first).size, 4, first.join());
});
test("Bei gleicher Ähnlichkeit gewinnt der bekanntere Duft", () => {
  const row = (id, brand, name, votes) => [id, brand, name, "m", 2020, ["Zitrone"], ["Rose"], ["Moschus"], ["zitrisch", "blumig"], "", votes, 3.8, ["Sommer"], "Tag"];
  const mini = createIndex([row(1, "A", "Start", 500), row(2, "B", "Klein", 200), row(3, "C", "Gross", 9000), [4, "D", "Anders", "m", 2020, ["Oud"], ["Leder"], ["Tabak"], ["ledrig"], "", 900, 4, ["Winter"], "Nacht"]]);
  assert.equal(mini.find({ seeds: [{ id: 1 }], limit: 3 })[0].id, 3);
});
