// Findet ähnliche Düfte über Duftrichtungen und Noten (TF-IDF + Kosinus).
// Seltene Noten zählen mehr als Moschus oder Bergamotte, die fast überall vorkommen.
const nk = s => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
const MIN_VOTES = 150;                     // nur Düfte vorschlagen, die genug Leute kennen
const POS = [1, .85, .7, .55, .45, .35];

// Begriffe eines Dufts: [Schlüssel, Gewicht, Anzeigename]
function terms(accords, layers) {
  const m = new Map(), add = (k, w, label) => { const e = m.get(k); if (!e || e.w < w) m.set(k, { w, label }); };
  accords.forEach((a, i) => add("a:" + nk(a), 1.6 * (POS[i] ?? .3), a));
  layers.forEach(([list, w]) => list.forEach(n => {
    add("n:" + nk(n), w, n);
    const parts = n.split(/[\s-]+/), head = nk(parts[parts.length - 1]);      // „Bulgarische Rose“ trifft auch „Rose“
    if (parts.length > 1 && head.length > 3) add("n:" + head, w * .6, n);
  }));
  return m;
}
const rowTerms = r => terms(r[8], [[r[5], .8], [r[6], 1], [r[7], 1.1]]);

export function createIndex(DATA) {
  const rows = DATA.filter(r => r[10] >= MIN_VOTES && r[8].length), byId = new Map(DATA.map(r => [r[0], r]));
  const docs = rows.map(rowTerms), df = new Map();
  docs.forEach(d => { for (const k of d.keys()) df.set(k, (df.get(k) || 0) + 1); });
  const idf = k => Math.log(1 + rows.length / (1 + (df.get(k) || rows.length)));
  const vector = t => { const v = new Map(); let len = 0; for (const [k, { w, label }] of t) { if (!df.has(k)) continue; const x = w * idf(k); v.set(k, { x, label }); len += x * x; } len = Math.sqrt(len); for (const e of v.values()) e.x /= len; return v; };
  const vecs = docs.map(vector), post = new Map();
  vecs.forEach((v, i) => { for (const [k, { x }] of v) { let p = post.get(k); if (!p) post.set(k, p = { i: [], x: [] }); p.i.push(i); p.x.push(x); } });
  // Bewertung (bei wenigen Stimmen Richtung Durchschnitt gezogen) und Bekanntheit
  const quality = rows.map(r => .5 * Math.min(1, Math.max(0, ((r[10] * r[11] + 300 * 3.8) / (r[10] + 300) - 3.2) / 1.3)) + .5 * Math.min(1, Math.log10(r[10] / MIN_VOTES) / 1.8));

  function find({ seeds, exclude = [], season = null, limit = 12 }) {
    const list = seeds.map((s, index) => {
      const r = s.id && byId.get(s.id), v = vector(r ? rowTerms(r) : terms(s.accords || [], [[s.notes || [], 1]]));
      return { index, v, w: Math.max(.1, s.w || 1), name: r ? nk(r[2]) : "", brand: r ? nk(r[1]) : "" };
    }).filter(s => s.v.size);
    if (!list.length) return [];
    const maxW = Math.max(...list.map(s => s.w)), sumW = list.reduce((a, s) => a + s.w, 0);
    const best = new Float32Array(rows.length), who = new Int16Array(rows.length).fill(-1), mean = new Float32Array(rows.length);
    list.forEach((s, si) => {
      const sim = new Float32Array(rows.length), pref = .85 + .15 * s.w / maxW;
      for (const [k, { x }] of s.v) { const p = post.get(k); for (let j = 0; j < p.i.length; j++) sim[p.i[j]] += x * p.x[j]; }
      for (let i = 0; i < sim.length; i++) { mean[i] += sim[i] * s.w / sumW; if (sim[i] * pref > best[i]) { best[i] = sim[i] * pref; who[i] = si; } }
    });
    const skip = new Set([...exclude, ...seeds.map(s => s.id)]), cand = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]; if (who[i] < 0 || skip.has(r[0]) || (season && !r[12].includes(season))) continue;
      cand.push([(list.length > 1 ? .8 * best[i] + .2 * mean[i] : best[i]) * .76 + quality[i] * .24, i]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    const out = [], perBrand = {}, perSeed = {}, cap = Math.ceil(limit / Math.min(list.length, 4));
    for (const [score, i] of cand) {
      if (out.length >= limit) break;
      const r = rows[i], s = list[who[i]], b = nk(r[1]), n = nk(r[2]);
      if (s.brand === b && s.name && (n.includes(s.name) || s.name.includes(n))) continue;      // Varianten desselben Dufts sind keine Entdeckung
      if ((perBrand[b] || 0) >= 2 || (perSeed[who[i]] || 0) >= cap) continue;
      perBrand[b] = (perBrand[b] || 0) + 1; perSeed[who[i]] = (perSeed[who[i]] || 0) + 1;
      const shared = [...vecs[i]].filter(([k]) => s.v.has(k)).map(([k, e]) => [e.x * s.v.get(k).x, e.label]).sort((x, y) => y[0] - x[0]);
      out.push({
        id: r[0], brand: r[1], name: r[2], gender: r[3], year: r[4], top: r[5], heart: r[6], base: r[7], accords: r[8], perfumer: r[9],
        votes: r[10], rating: r[11], seasons: r[12], daytime: r[13], image: `https://fimgs.net/mdimg/perfume/375x500.${r[0]}.jpg`,
        match: Math.max(1, Math.min(99, Math.round(score * 100))), seed: s.index, shared: [...new Set(shared.map(x => x[1]))].slice(0, 3),
      });
    }
    if (list.length < 2) return out;
    // Reihum aus der Sammlung, damit nicht mehrere Karten hintereinander denselben Duft als Vorbild haben
    const turn = {}, order = new Map(out.map(d => [d, (turn[d.seed] = (turn[d.seed] || 0) + 1)]));
    return out.sort((a, b) => order.get(a) - order.get(b) || b.match - a.match);
  }
  return { find };
}
