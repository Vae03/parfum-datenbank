import DATA from "../data/perfumes.json" with { type: "json" };
import { createIndex } from "../lib/similar.js";

// Ähnliche und passende Düfte.
// POST { seeds: [{ id } | { accords, notes }, w?], exclude?: [id], season?, limit? }
// POST statt GET, damit die Auswahl nicht in Adressen und Logfiles landet.
let index;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const words = a => (Array.isArray(a) ? a : []).filter(x => typeof x === "string").slice(0, 40).map(x => x.slice(0, 60));

export async function POST(request) {
  const text = await request.text();
  if (text.length > 100_000) return json({ error: "Zu groß" }, 413);
  let b; try { b = JSON.parse(text); } catch { return json({ error: "Ungültiges JSON" }, 400); }
  if (!Array.isArray(b?.seeds)) return json({ error: "seeds fehlt" }, 400);
  const seeds = b.seeds.slice(0, 80).map(s => ({ id: Number(s?.id) || 0, w: Math.min(100, Number(s?.w) || 1), accords: words(s?.accords), notes: words(s?.notes) }));
  const season = ["Frühling", "Sommer", "Herbst", "Winter"].includes(b.season) ? b.season : null;
  index ??= createIndex(DATA);
  return json({ results: index.find({ seeds, season, exclude: (Array.isArray(b.exclude) ? b.exclude : []).slice(0, 1000).map(Number), limit: Math.min(30, Math.max(1, Number(b.limit) || 12)) }) });
}
