import DATA from "../data/perfumes.json" with { type: "json" };

// Durchsucht die Fragrantica-Datenbank (~70.000 Düfte).
// GET /api/search?q=joop homme   → bis zu 30 Treffer, beliebteste zuerst
// GET /api/search?id=16939        → genau ein Duft

const ALIASES = {
  jpg: "jean paul gaultier", gaultier: "jean paul gaultier", ysl: "yves saint laurent", pdm: "parfums de marly",
  mfk: "maison francis kurkdjian", tf: "tom ford", lv: "louis vuitton", dg: "dolce gabbana", "d&g": "dolce gabbana",
  ck: "calvin klein", ch: "carolina herrera", ga: "giorgio armani", armani: "armani", boss: "hugo boss", acqua: "acqua",
  margiela: "maison margiela", replica: "replica", mm: "maison margiela", rabanne: "rabanne", vr: "viktor rolf",
};
const nk = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const words = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter(Boolean);

// Suchindex einmal pro Funktions-Instanz aufbauen
const INDEX = DATA.map(r => {
  const w = words(r[1] + " " + r[2]);
  return { r, flat: nk(r[1]) + " " + nk(r[2]) + " " + w.join(" "), words: w, brand: nk(r[1]), name: nk(r[2]), pop: Math.log10((r[10] || 0) + 1) };
});
const BY_ID = new Map(DATA.map(r => [r[0], r]));

const toObj = r => ({
  id: r[0], brand: r[1], name: r[2], gender: r[3], year: r[4],
  top: r[5], heart: r[6], base: r[7], accords: r[8], perfumer: r[9],
  votes: r[10], rating: r[11], seasons: r[12], daytime: r[13],
  image: `https://fimgs.net/mdimg/perfume/375x500.${r[0]}.jpg`,
});

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, max-age=0, must-revalidate",   // Browser: immer frisch
    "vercel-cdn-cache-control": "max-age=86400",               // Vercel-CDN: 1 Tag (wird bei jedem Deploy geleert)
  },
});

export function GET(request) {
  const params = new URL(request.url).searchParams;
  const id = +params.get("id");
  if (id) { const r = BY_ID.get(id); return r ? json(toObj(r)) : json({ error: "nicht gefunden" }, 404); }

  const raw = (params.get("q") || "").slice(0, 120);
  const expanded = raw.split(/\s+/).map(w => ALIASES[w.toLowerCase()] || w).join(" ");
  const tokens = words(expanded);
  if (!tokens.length) return json({ results: [] });
  const full = nk(expanded);

  const strict = [], loose = [];
  for (const e of INDEX) {
    let ok = true, prefixAll = true, score = e.pop;
    for (const t of tokens) {
      if (!e.flat.includes(t)) { ok = false; break; }
      if (e.words.some(w => w.startsWith(t))) score += 2; else prefixAll = false; // Wortanfang zählt mehr
      if (e.words.includes(t)) score += 1;
    }
    if (!ok) continue;
    const hits = prefixAll || (e.brand + e.name).startsWith(full) ? strict : loose;
    if (e.name === full || e.brand + e.name === full) score += 12;   // exakter Treffer
    else if (e.name.startsWith(full) || (e.brand + e.name).startsWith(full)) score += 5;
    if (tokens.every(t => e.brand.includes(t))) score += 1.5;        // nur Marke getippt → ganze Marke zeigen
    hits.push([score, e.r]);
  }
  const hits = strict.length ? strict : loose; // Treffer mitten im Wort nur, wenn sonst nichts passt
  hits.sort((a, b) => b[0] - a[0]);
  return json({ total: hits.length, results: hits.slice(0, 30).map(h => toObj(h[1])) });
}
