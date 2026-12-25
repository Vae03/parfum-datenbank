import test from "node:test";
import assert from "node:assert/strict";
import { POST as weather } from "../api/weather.js";
import { POST as discover } from "../api/discover.js";

const req = body => new Request("http://localhost/api", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

test("Wetter: Standort wird vor der Abfrage gerundet", async t => {
  let url; t.mock.method(globalThis, "fetch", async u => { url = String(u); return Response.json({ current: { temperature_2m: 7.4, weather_code: 3 }, daily: { temperature_2m_max: [9] } }); });
  const r = await weather(req({ lat: 54.62871, lon: 9.37654 }));
  assert.deepEqual(await r.json(), { temp: 7.4, max: 9, code: 3 });
  assert.match(url, /latitude=54\.6&longitude=9\.4&/);
});
test("Wetter: falsche Eingaben und Ausfälle ergeben klare Fehler", async t => {
  t.mock.method(globalThis, "fetch", async () => new Response("", { status: 500 }));
  assert.equal((await weather(req("kein json"))).status, 400);
  assert.equal((await weather(req({ lat: 999, lon: 0 }))).status, 400);
  assert.equal((await weather(req({ lat: null, lon: null }))).status, 400);
  assert.equal((await weather(req({ lat: 1, lon: 1 }))).status, 502);
});
test("Entdecken: ungültige Anfragen werden abgelehnt, gültige beantwortet", async () => {
  assert.equal((await discover(req("x"))).status, 400);
  assert.equal((await discover(req({}))).status, 400);
  const d = await (await discover(req({ seeds: [{ id: 30529 }, null, { id: "x" }], limit: 999 }))).json();
  assert.ok(d.results.length > 5 && d.results.length <= 30);
});
