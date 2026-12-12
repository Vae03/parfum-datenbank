// Baut data/perfumes.json aus den Fragrantica-CSV-Dateien.
// Aufruf: node scripts/build-db.mjs <Ordner mit fra_perfumes.csv, fra_cleaned.csv>
import { parse } from "csv-parse/sync";
import fs from "node:fs";
import path from "node:path";
import { NOTES_DE, ACCORDS_DE } from "./de.mjs";

const dir = process.argv[2];
if (!dir) { console.error("Ordner angeben"); process.exit(1); }
const opts = { columns: true, relax_quotes: true, relax_column_count: true, skip_records_with_error: true };
const P = parse(fs.readFileSync(path.join(dir, "fra_perfumes.csv"), "utf8"), opts);
const C = parse(fs.readFileSync(path.join(dir, "fra_cleaned.csv"), "latin1"), { ...opts, delimiter: ";" });

const nk = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const idOf = u => u?.match(/-(\d+)\.html/)?.[1];
const cById = new Map(C.map(r => [idOf(r.url), r]));

const titleCase = s => s.replace(/(^|[\s(-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
const de = n => { const k = n.trim().toLowerCase(); return NOTES_DE[k] || titleCase(k); };
const splitNotes = s => (s || "").split(/,\s*|\s+and\s+/).map(x => x.trim()).filter(x => x && x !== "unknown");
const uniq = a => [...new Set(a)];

// ---- Jahreszeiten aus den Duftrichtungen ----
const W = {
  Sommer: { citrus: 3, fresh: 2.5, aquatic: 3, marine: 3, ozonic: 2.5, green: 1.5, "fresh spicy": 1.5, tropical: 2.5, salty: 2, coconut: 1.5, fruity: 1, aromatic: .5, mineral: 1.5 },
  Frühling: { floral: 2.5, "white floral": 2, "yellow floral": 2, rose: 2, violet: 2, iris: 1.5, green: 2, powdery: 1.5, fruity: 1.5, aldehydic: 1.5, lavender: 1.5, herbal: 1.5, soapy: 1.5, tuberose: 1.5, citrus: 1, fresh: 1 },
  Herbst: { woody: 2.5, "warm spicy": 2, leather: 2.5, tobacco: 2.5, earthy: 2, patchouli: 2, mossy: 2, smoky: 1.5, oud: 2, cinnamon: 1.5, "soft spicy": 2, aromatic: 1, balsamic: 1.5, whiskey: 2, rum: 1.5, nutty: 1.5, coffee: 1.5, conifer: 1.5, sweet: .8, vanilla: 1, honey: 1, caramel: 1, amber: 1.5 },
  Winter: { amber: 2.5, vanilla: 2.5, sweet: 2, balsamic: 2, caramel: 2.5, honey: 2, cacao: 2.5, chocolate: 2.5, oud: 2, "warm spicy": 2, animalic: 1.5, smoky: 1.5, almond: 1.5, lactonic: 1.5, musky: .5, tobacco: 1.5, cherry: 1.5, rum: 1.5, gourmand: 2, leather: 1 },
};
function seasonsFor(accords) {
  const score = Object.fromEntries(Object.keys(W).map(s => [s, 0]));
  accords.forEach((a, i) => { const w = Math.max(1, 6 - i); for (const s in W) score[s] += (W[s][a] || 0) * w; });
  const max = Math.max(...Object.values(score));
  if (max === 0) return [];
  return Object.entries(score).filter(([, v]) => v >= max * .55).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s]) => s)
    .sort((a, b) => ["Frühling", "Sommer", "Herbst", "Winter"].indexOf(a) - ["Frühling", "Sommer", "Herbst", "Winter"].indexOf(b));
}
function daytimeFor(accords) {
  const top = accords.slice(0, 4);
  const night = top.filter(a => ["amber", "vanilla", "sweet", "oud", "warm spicy", "leather", "tobacco", "animalic", "caramel", "cacao", "smoky", "balsamic"].includes(a)).length;
  const day = top.filter(a => ["citrus", "fresh", "aquatic", "green", "marine", "ozonic", "fresh spicy", "aromatic", "herbal", "soapy"].includes(a)).length;
  return night >= day + 2 ? "Nacht" : day >= night + 2 ? "Tag" : "Tag & Nacht";
}

// ---- Marke und Name aus "Name"-Feld + URL ----
function names(r) {
  const seg = decodeURIComponent(r.url.split("/perfume/")[1]?.split("/")[0] || "");
  let rest = (r.Name || "").replace(/\s*for (women and men|women|men)\s*$/i, "").trim();
  const target = nk(seg);
  for (let i = 0; i < rest.length; i++) {
    if (i > 0 && rest[i - 1] !== " ") continue;
    if (nk(rest.slice(i)) === target) {
      const name = rest.slice(0, i).trim();
      return { brand: rest.slice(i).trim(), name: name || rest };
    }
  }
  return { brand: seg.replace(/-/g, " "), name: rest };
}

const out = [];
let withPyr = 0, withFlat = 0;
for (const r of P) {
  const id = idOf(r.url); if (!id) continue;
  const c = cById.get(id);
  const { brand, name } = names(r);
  const desc = r.Description || "";
  let top = [], heart = [], base = [];
  const pm = desc.match(/Top notes? (?:is|are) (.*?); middle notes? (?:is|are) (.*?); base notes? (?:is|are) (.*?)\.(?=[A-Z\s]|$)/);
  if (c && (c.Top || c.Middle || c.Base) && c.Top !== "unknown") { top = splitNotes(c.Top); heart = splitNotes(c.Middle); base = splitNotes(c.Base); }
  else if (pm) { top = splitNotes(pm[1]); heart = splitNotes(pm[2]); base = splitNotes(pm[3]); }
  else {
    const fm = desc.match(/(?:Fragrance notes|The notes|Notes) (?:are|is|include) (.*?)\.(?=[A-Z\s]|$)/i);
    if (fm) { heart = splitNotes(fm[1]); withFlat++; }
  }
  if (top.length || base.length) withPyr++;
  const accords = (r["Main Accords"] || "").replace(/[\[\]']/g, "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  const year = +(c?.Year) || +(desc.match(/launched in (\d{4})/)?.[1]) || null;
  const perfumers = (r.Perfumers || "").replace(/[\[\]']/g, "").split(",").map(s => s.trim()).filter(Boolean).join(", ");
  const g = /women and men/i.test(r.Gender) ? "u" : /women/i.test(r.Gender) ? "w" : /men/i.test(r.Gender) ? "m" : "u";
  out.push([
    +id, brand, name, g, year,
    uniq(top.map(de)), uniq(heart.map(de)), uniq(base.map(de)),
    accords.slice(0, 6).map(a => ACCORDS_DE[a] || a),
    perfumers, +String(r["Rating Count"] || "0").replace(/[^0-9]/g, "") || 0, +String(r["Rating Value"] || "0").replace(",", ".") || 0,
    seasonsFor(accords), accords.length ? daytimeFor(accords) : "",
  ]);
}
out.sort((a, b) => b[10] - a[10]); // beliebteste zuerst
const outFile = new URL("../data/perfumes.json", import.meta.url);
fs.mkdirSync(new URL("../data/", import.meta.url), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out));
console.log(`${out.length} Düfte · Pyramide: ${withPyr} · flache Noten: ${withFlat} · ${(fs.statSync(outFile).size / 1e6).toFixed(1)} MB`);
