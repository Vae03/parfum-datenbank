// Der echte Service Worker mit nachgebautem Speicher und Netz
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const CODE = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const ORIGIN = "https://duft.test", wait = ms => new Promise(r => setTimeout(r, ms));

function worker(net) {
  const stores = new Map(), on = {}, keyOf = k => new URL(typeof k === "string" ? k : k.url, ORIGIN).href;
  const open = async n => { if (!stores.has(n)) stores.set(n, new Map()); const m = stores.get(n); return { match: async k => m.get(keyOf(k))?.clone(), put: async (k, r) => void m.set(keyOf(k), r), addAll: async l => { for (const r of l) m.set(keyOf(r), await net(new URL(keyOf(r)).pathname)); }, keys: async () => [...m.keys()].map(url => ({ url })), delete: async k => m.delete(keyOf(k)) }; };
  class Req { constructor(u, o = {}) { this.url = new URL(u, ORIGIN).href; this.method = "GET"; this.mode = "cors"; Object.assign(this, o); } }
  const ctx = { self: { addEventListener: (n, f) => on[n] = f, skipWaiting() {}, clients: { claim() {} } }, caches: { open, keys: async () => [...stores.keys()], delete: async n => stores.delete(n) }, fetch: r => net(new URL(r.url).pathname), location: { origin: ORIGIN }, Request: Req, Response, URL, Promise, setTimeout: (f, ms) => setTimeout(f, ms / 50) };
  vm.runInNewContext(CODE, ctx);
  const run = async (name, extra = {}) => { const jobs = []; let out; on[name]({ waitUntil: p => jobs.push(p), respondWith: p => out = p, ...extra }); const r = await out; return { r, handled: !!out, done: Promise.all(jobs) }; };
  return {
    install: async () => (await run("install")).done,
    get: async (path, o = {}) => { const x = await run("fetch", { request: new Req(path, o), clientId: o.client || "", resultingClientId: o.opens || "" }); return x.handled ? x.r.text() : null; },
  };
}
const nav = opens => ({ mode: "navigate", opens });
const reply = t => new Response(t);

test("Online kommt immer die neueste Fassung", async () => {
  let v = "alt"; const w = worker(async p => reply(v + p)); await w.install(); v = "neu";
  assert.equal(await w.get("/", nav("a")), "neu/"); assert.equal(await w.get("/core.js", { client: "a" }), "neu/core.js");
});
test("Offline startet die App aus dem Speicher", async () => {
  let on = true; const w = worker(async p => { if (!on) throw new TypeError("offline"); return reply("alt" + p); }); await w.install(); on = false;
  assert.equal(await w.get("/", nav("a")), "alt/"); assert.equal(await w.get("/core.js", { client: "a" }), "alt/core.js");
});
test("Langsames Netz nach einem Update: nie alte und neue Dateien gemischt", async () => {
  let v = "alt", slow = 0; const w = worker(async p => { await wait(p === "/" ? slow : 0); return reply(v + p); }); await w.install(); v = "neu"; slow = 150;
  assert.equal(await w.get("/", nav("a")), "alt/"); assert.equal(await w.get("/core.js", { client: "a" }), "alt/core.js");
  await wait(200); slow = 1e4;                      // die verspätete Startseite darf den alten Satz nicht verändern
  assert.equal(await w.get("/", nav("b")), "alt/"); assert.equal(await w.get("/app.js", { client: "b" }), "alt/app.js");
});
test("Neue Startseite, langsames Modul: auf die neue Fassung warten", async () => {
  let v = "alt", slow = 0; const w = worker(async p => { await wait(p === "/core.js" ? slow : 0); return reply(v + p); }); await w.install(); v = "neu"; slow = 150;
  assert.equal(await w.get("/", nav("a")), "neu/"); assert.equal(await w.get("/core.js", { client: "a" }), "neu/core.js");
});
test("Sync, Wetter und Vorschläge laufen nie über den Speicher, Bilder schon", async () => {
  let n = 0; const w = worker(async p => reply(p + ++n));
  for (const p of ["/api/collection", "/api/weather", "/api/discover", "/api/search?q=x"]) assert.equal(await w.get(p), null);
  assert.equal(await w.get("/api/img?u=a"), "/api/img1"); assert.equal(await w.get("/api/img?u=a"), "/api/img1");
});
