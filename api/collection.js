import { createHash } from "node:crypto";
import { getRedis, json } from "../lib/redis.js";

// Speichert die Sammlung online unter einem geheimen Sync-Code,
// damit Handy und PC dieselbe Sammlung sehen. Gespeichert wird nur unter einem
// SHA-256-Hash des Codes; nach 24 Monaten ohne Änderung wird der Eintrag automatisch gelöscht.
const TTL = 60 * 60 * 24 * 730;

const keyFor = code => "collection:" + createHash("sha256").update("parfum:" + code).digest("hex");

function readCode(request) {
  const code = (request.headers.get("x-sync-code") || "").trim();
  return code.length >= 8 && code.length <= 100 ? code : null;
}

export async function GET(request) {
  const code = readCode(request);
  if (!code) return json({ error: "Sync-Code fehlt oder zu kurz (mind. 8 Zeichen)" }, 400);
  const redis = await getRedis().catch(() => null);
  if (!redis) return json({ error: "Datenbank nicht verbunden" }, 503);
  const raw = await redis.get(keyFor(code));
  return json(raw ? JSON.parse(raw) : { items: [], imgChoice: {}, updatedAt: 0 });
}

export async function PUT(request) {
  const code = readCode(request);
  if (!code) return json({ error: "Sync-Code fehlt oder zu kurz (mind. 8 Zeichen)" }, 400);
  const redis = await getRedis().catch(() => null);
  if (!redis) return json({ error: "Datenbank nicht verbunden" }, 503);
  const body = await request.text();
  if (body.length > 2_000_000) return json({ error: "Zu groß" }, 413);
  let data;
  try { data = JSON.parse(body); } catch { return json({ error: "Ungültiges JSON" }, 400); }
  if (!Array.isArray(data.items)) return json({ error: "items fehlt" }, 400);
  const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  // v 2: mit Merkliste und Löschvermerken (del/wdel), damit zwei Geräte zusammengeführt werden können
  const doc = { v: data.v === 2 ? 2 : 1, items: data.items, imgChoice: obj(data.imgChoice), wish: Array.isArray(data.wish) ? data.wish : [], del: obj(data.del), wdel: obj(data.wdel), updatedAt: Date.now() };
  await redis.set(keyFor(code), JSON.stringify(doc), { EX: TTL });
  return json({ ok: true, updatedAt: doc.updatedAt });
}

// Löscht die online gespeicherte Sammlung zu diesem Code (Recht auf Löschung, Art. 17 DSGVO)
export async function DELETE(request) {
  const code = readCode(request);
  if (!code) return json({ error: "Sync-Code fehlt oder zu kurz (mind. 8 Zeichen)" }, 400);
  const redis = await getRedis().catch(() => null);
  if (!redis) return json({ error: "Datenbank nicht verbunden" }, 503);
  const n = await redis.del(keyFor(code));
  return json({ ok: true, deleted: n > 0 });
}
