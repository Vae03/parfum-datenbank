// Zwei Geräte mit dem echten core.js, jedes mit eigenem Speicher, gegen einen nachgebauten Server
import test from "node:test";
import assert from "node:assert/strict";

const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener() {}, append() {}, style: {}, textContent: "" });
globalThis.document = { getElementById: el, querySelectorAll: () => [], addEventListener() {}, createElement: el, documentElement: { style: { setProperty() {} } }, body: { style: {} }, hidden: false };
globalThis.window = {}; globalThis.addEventListener = () => {};
const memory = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k) }; };

let server = {}, offline = false;
globalThis.fetch = async (url, { method, headers, body }) => {
  if (offline) throw new TypeError("Failed to fetch");
  const code = headers["x-sync-code"]; let out = { ok: true };
  if (method === "GET") out = server[code] ? structuredClone(server[code]) : { items: [], imgChoice: {}, updatedAt: 0 };
  if (method === "PUT") { const d = JSON.parse(body); server[code] = { v: d.v === 2 ? 2 : 1, items: d.items, imgChoice: d.imgChoice || {}, wish: d.wish || [], del: d.del || {}, wdel: d.wdel || {}, updatedAt: Date.now() }; }
  if (method === "DELETE") delete server[code];
  return { ok: true, json: async () => out };
};
let n = 0;
async function device(init) { globalThis.localStorage = memory(init); return import(`../core.js?geraet=${++n}`); }
const P = (id, o = {}) => ({ id, brand: "B", name: "N" + id, fake: "", top: [], heart: [], base: [], seasons: [], worn: 0, lastWorn: null, ...o });
const wait = ms => new Promise(r => setTimeout(r, ms));
const names = d => d.S.items.map(p => p.name).sort().join();
const CODE = "geheim-1234";

test("Erstes Verbinden führt beide Sammlungen zusammen", async () => {
  server = {};
  const a = await device({ "parfum-db": JSON.stringify([P(1), P(2)]) }), b = await device({ "parfum-db": JSON.stringify([P(3)]) });
  await a.connectSync(CODE); await b.connectSync(CODE); await a.syncNow();
  assert.equal(names(a), "N1,N2,N3"); assert.equal(names(b), "N1,N2,N3");
});
test("Gleichzeitige Änderungen an verschiedenen Düften bleiben beide erhalten, Gelöschtes bleibt gelöscht", async () => {
  server = {};
  const a = await device({ "parfum-db": JSON.stringify([P(1), P(2), P(3)]) }), b = await device();
  await a.connectSync(CODE); await b.connectSync(CODE); await wait(5);
  a.S.items.find(p => p.id === 1).worn = 5; a.save(); b.S.items.find(p => p.id === 2).stars = 4; b.S.items = b.S.items.filter(p => p.id !== 3); b.save();
  await a.syncNow(); await b.syncNow(); await a.syncNow();
  for (const d of [a, b]) { assert.equal(names(d), "N1,N2"); assert.equal(d.S.items.find(p => p.id === 1).worn, 5); assert.equal(d.S.items.find(p => p.id === 2).stars, 4); }
});
test("Umstieg: ein schon verbundenes Gerät mit altem Datenstand verliert nichts", async () => {
  const items = [P(1, { worn: 7, lastWorn: 1000 }), P(2)];
  server = { [CODE]: { items, imgChoice: { x: "y" }, updatedAt: 2000 } };
  const a = await device({ "parfum-db": JSON.stringify(items), "parfum-sync": CODE, "parfum-updated": "2000" });
  await a.syncNow();
  assert.equal(names(a), "N1,N2"); assert.equal(server[CODE].v, 2); assert.equal(server[CODE].items.find(p => p.id === 1).worn, 7);
});
test("Umstieg: war der Server neuer, gewinnt er; ein leeres Gerät überschreibt ihn nie", async () => {
  server = { [CODE]: { items: [P(1, { worn: 9 }), P(2)], imgChoice: {}, updatedAt: 5000 } };
  const a = await device({ "parfum-db": JSON.stringify([P(1, { worn: 3 })]), "parfum-sync": CODE, "parfum-updated": "2000" });
  await a.syncNow(); assert.equal(a.S.items.find(p => p.id === 1).worn, 9); assert.equal(names(a), "N1,N2");
  const b = await device(); await b.connectSync(CODE); assert.equal(names(b), "N1,N2"); assert.equal(server[CODE].items.length, 2);
});
test("Offline geändert, später abgeglichen", async () => {
  server = {};
  const a = await device({ "parfum-db": JSON.stringify([P(1)]) }), b = await device();
  await a.connectSync(CODE); await b.connectSync(CODE); await wait(5);
  offline = true; a.S.items.push(P(4)); a.save(); await assert.rejects(a.syncNow()); offline = false;
  await a.syncNow(); await b.syncNow(); assert.equal(names(b), "N1,N4");
});
test("Merkliste wandert mit, eine entfernte Vormerkung kommt nicht zurück", async () => {
  server = {};
  const a = await device({ "parfum-db": JSON.stringify([P(1)]) }), b = await device();
  a.S.wish.push({ id: 77, name: "W" }); a.save(); await a.connectSync(CODE); await b.connectSync(CODE); assert.equal(b.S.wish.length, 1); await wait(5);
  b.S.wish = []; b.save(); await b.syncNow(); await a.syncNow(); assert.equal(a.S.wish.length, 0);
});
test("Ein unveränderter Stand wird nicht noch einmal hochgeladen", async () => {
  server = {};
  const a = await device({ "parfum-db": JSON.stringify([P(1), P(2)]) });
  await a.connectSync(CODE); await a.syncNow(); const t = server[CODE].updatedAt; await wait(5); await a.syncNow(); assert.equal(server[CODE].updatedAt, t);
});
test("Geladene Daten: Zahlenfelder sind immer Zahlen, eingeschleustes Markup kommt nicht durch", async () => {
  const bad = '"><img src=x onerror=alert(1)>';
  const a = await device({ "parfum-db": JSON.stringify([P(1, { id: "7", worn: bad, stars: bad, size: bad, price: "49.95", log: [{ t: bad, c: bad, o: "alltag" }, { t: "5000", c: "12" }] }), P(bad)]) });
  assert.equal(a.S.items.length, 1); const [p] = a.S.items;
  assert.equal(p.id, 7); assert.equal(p.worn, 0); assert.equal(p.price, 49.95); assert.ok(!JSON.stringify(p).includes("onerror")); assert.deepEqual(p.log, [{ t: 5000, c: 12 }]);
});
