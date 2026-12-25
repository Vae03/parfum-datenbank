// Hinzufügen und Bearbeiten: Suche in der Duft-Datenbank, danach die Details
import { nk, setWorn } from "./engine.js";
import { $, S, I, act as actions, bingCandidates, closeOv, describe, display, esc, fimg, imgFor, openOv, pkey, px, pyramid, save, seasonTags, toast } from "./core.js";
import { openDetail } from "./detail.js";

const SEASONS = ["Frühling", "Sommer", "Herbst", "Winter"];
const split = s => s.split(",").map(x => x.trim()).filter(Boolean);
const DB = new Map(PERFUME_LIST.map(p => [pkey(p.brand, p.name), p]));
const ALIAS = Object.fromEntries(Object.entries(BRAND_ALIASES).map(([k, v]) => [nk(k), v]));
function guessSeasons(notes) {
  const txt = notes.join(" ").toLowerCase();
  const score = Object.entries(SEASON_HINTS).map(([s, ws]) => [s, ws.filter(w => txt.includes(w)).length]);
  const max = Math.max(...score.map(x => x[1]));
  return max === 0 ? ["Ganzjährig"] : score.filter(x => x[1] >= Math.max(1, max - 1)).map(x => x[0]).sort((a, b) => SEASONS.indexOf(a) - SEASONS.indexOf(b));
}

// ---------- Duft-Datenbank (≈70.000 Düfte, /api/search) ----------
const searchCache = new Map();
let apiOnline = true;
async function searchDb(q) {
  const key = q.toLowerCase().trim();
  if (searchCache.has(key)) return searchCache.get(key);
  const r = await fetch("/api/search?q=" + encodeURIComponent(key));
  if (!r.ok) throw new Error("Datenbank nicht erreichbar");
  const d = await r.json();
  searchCache.set(key, d);
  return d;
}
const GENDER = { m: "Herren", w: "Damen", u: "Unisex" };

// =====================================================================
//  Hinzufügen – Schritt 1: Suche
// =====================================================================
let results = [], act = 0, searching = false, remote = null, remoteQ = "", searchT = null;

function expandQuery(q) {
  return q.split(/\s+/).map(w => ALIAS[nk(w)] || w).join(" ");
}
function localMatches(q) {
  const tokens = expandQuery(q).split(/\s+/).map(nk).filter(Boolean);
  if (!tokens.length) return [];
  return PERFUME_LIST.filter(p => { const hay = nk(p.brand) + " " + nk(p.name) + " " + nk(p.brand + p.name); return tokens.every(t => hay.includes(t)); });
}
function mark(text, q) {
  let out = esc(text);
  expandQuery(q).split(/\s+/).filter(w => w.length > 1).forEach(w => {
    out = out.replace(new RegExp("(^|\\s)(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "$1<mark>$2</mark>");
  });
  return out;
}

// Suchbegriff + Fragrantica-ID (für das Bild)
const STARTERS = [["Dior Sauvage", 31861], ["Creed Aventus", 9828], ["Xerjoff Naxos", 30529], ["Joop! Homme", 1251], ["Parfums de Marly Layton", 39314], ["Tom Ford Tobacco Vanille", 1825],
  ["Maison Francis Kurkdjian Baccarat Rouge 540", 33519], ["Versace Eros", 16657], ["Yves Saint Laurent La Nuit de l'Homme", 5521], ["Chanel Bleu de Chanel", 9099], ["Lancôme La Vie Est Belle", 14982], ["Lattafa Khamrah", 75805], ["Jean Paul Gaultier Le Male", 430], ["Giorgio Armani Acqua di Gio", 410]];

function renderResults() {
  const q = $("q").value.trim();
  let found = [], total = 0, head = "";
  if (!q) {
    // Was schon in der Sammlung steht, nicht noch einmal vorschlagen
    results = S.wish.length ? S.wish.slice(0, 8).map(p => ({ type: "db", p }))
      : STARTERS.filter(([, id]) => !S.items.some(p => p.fragranticaId === id)).slice(0, 6).map(([q, id]) => ({ type: "suggest", q, img: fimg(id) }));
    head = !results.length ? "" : S.wish.length ? "Von deiner Merkliste" : "Beliebte Düfte";
  } else {
    if (apiOnline && remote && remoteQ === q) { found = remote.results; total = remote.total; }
    else if (!apiOnline) { found = localMatches(q).slice(0, 10).map(p => ({ ...p, image: null, local: true })); total = found.length; }
    results = found.map(p => ({ type: "db", p }));
    if (q.length >= 2) results.push({ type: "manual", q });
    head = total > found.length ? `${total.toLocaleString("de-DE")} Treffer · die beliebtesten` : found.length ? `${total} Treffer` : "";
  }
  if (act >= results.length) act = 0;

  let html = head ? `<div class="res-head">${head}</div>` : "";
  results.forEach((r, i) => {
    const cls = `res ${i === act ? "act" : ""}`;
    if (r.type === "suggest") {
      html += `<div class="${cls}" data-i="${i}"><div class="res-img" style="background-image:url('${esc(px(r.img))}')"></div><div class="res-txt"><div class="res-t">${esc(r.q)}</div></div><kbd>↵</kbd></div>`;
    } else if (r.type === "db") {
      const p = r.p, notes = [...p.top, ...p.heart].slice(0, 3);
      const sub = [p.year, GENDER[p.gender], (p.seasons || []).join(", "), notes.length ? notes.join(", ") : (p.accords || []).slice(0, 3).join(", ")].filter(Boolean).join(" · ");
      html += `<div class="${cls}" data-i="${i}">
        <div class="res-img" style="background-image:url('${esc(px(p.image || imgFor(p.brand, p.name)))}')"></div>
        <div class="res-txt"><div class="res-t">${mark(p.name, q)} <span class="muted">· ${mark(p.brand, q)}</span></div>
        <div class="res-s">${esc(sub)}</div></div><kbd>↵</kbd></div>`;
    } else {
      if (found.length) html += `<div class="res-head">Nicht dabei?</div>`;
      html += `<div class="${cls}" data-i="${i}"><div class="res-ai">${I.pen}</div>
        <div class="res-txt"><div class="res-t">„${esc(r.q)}“ selbst eintragen</div><div class="res-s">Marke, Name und Noten von Hand</div></div><kbd>↵</kbd></div>`;
    }
  });
  if (q && searching && !found.length) html = `<div class="loading"><div class="spinner"></div>Suche in ${apiOnline ? "70.000 Düften" : "der Datenbank"} …</div>` + html;
  $("results").innerHTML = html;
  $("results").querySelector(".act")?.scrollIntoView({ block: "nearest" });
}

function runSearch() {
  const q = $("q").value.trim();
  clearTimeout(searchT);
  if (!q || !apiOnline) { searching = false; renderResults(); return; }
  searching = true; renderResults();
  searchT = setTimeout(async () => {
    try {
      const d = await searchDb(q);
      if ($("q").value.trim() !== q) return; // veraltete Antwort
      remote = d; remoteQ = q;
    } catch { apiOnline = false; }
    searching = false; renderResults();
  }, 140);
}

function chooseResult(i) {
  const r = results[i]; if (!r) return;
  if (r.type === "suggest") { $("q").value = r.q; act = 0; runSearch(); return; }
  if (r.type === "db") { openStep2(r.p.local ? draftFromLocal(r.p) : draftFromApi(r.p)); return; }
  const words = expandQuery(r.q);
  const known = remote?.results?.[0]?.brand;
  const brand = [known, ...PERFUME_LIST.map(p => p.brand)].filter(Boolean).find(b => nk(words).startsWith(nk(b))) || "";
  openStep2({ brand, name: brand ? words.slice(brand.length).trim() : words, top: [], heart: [], base: [], seasons: [], manual: true });
}

$("q").addEventListener("input", () => { act = 0; runSearch(); });
$("q").addEventListener("keydown", e => {
  if (e.key === "ArrowDown") { e.preventDefault(); act = Math.min(act + 1, results.length - 1); renderResults(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); act = Math.max(act - 1, 0); renderResults(); }
  else if (e.key === "Enter") { e.preventDefault(); chooseResult(act); }
});
$("results").addEventListener("mousedown", e => { const el = e.target.closest(".res"); if (el) { e.preventDefault(); chooseResult(+el.dataset.i); } });
$("results").addEventListener("mousemove", e => { const el = e.target.closest(".res"); if (el && +el.dataset.i !== act) { act = +el.dataset.i; $("results").querySelectorAll(".res").forEach(x => x.classList.toggle("act", x === el)); } });

// =====================================================================
//  Hinzufügen – Schritt 2: Details
// =====================================================================
let draft = null, editId = null, chosenImg = null, ownType = "dupe";

const draftFromLocal = p => ({ ...p, manual: false, manualNotes: false });
export const draftFromApi = d => {
  const hasNotes = d.top.length + d.heart.length + d.base.length > 0;
  return {
    brand: d.brand, name: d.name, top: d.top, heart: d.heart, base: d.base, accords: d.accords,
    seasons: d.seasons, daytime: d.daytime, year: d.year, perfumer: d.perfumer, gender: d.gender,
    family: (d.accords || []).slice(0, 3).join(", "), description: describe(d), votes: d.votes, rating: d.rating,
    fragrantica: d.image, fragranticaId: d.id, manual: false, manualNotes: !hasNotes,
  };
};

function currentDraft() {
  if (!draft.manual && !draft.manualNotes) return draft;
  const top = split($("mTop").value), heart = split($("mHeart").value), base = split($("mBase").value);
  const out = { ...draft, top, heart, base };
  if (!draft.manual && !(draft.seasons || []).length && top.length + heart.length + base.length) out.seasons = guessSeasons([...top, ...heart, ...base]);
  if (draft.manual) Object.assign(out, { brand: $("mBrand").value.trim(), name: $("mName").value.trim(), seasons: guessSeasons([...top, ...heart, ...base]) });
  return out;
}

export function openStep2(d, item) {
  draft = d; editId = item?.id ?? null;
  chosenImg = item?.img || imgFor(d.brand, d.name, d.fragrantica);
  ownType = item ? (item.fake ? "dupe" : "original") : "dupe";
  $("fake").value = item?.fake || "";
  $("worn").value = item?.worn ?? 0;
  $("mImg").value = "";
  $("mBrand").value = d.brand || ""; $("mName").value = d.name || "";
  $("mTop").value = d.top.join(", "); $("mHeart").value = d.heart.join(", "); $("mBase").value = d.base.join(", ");
  $("step1").style.display = "none";
  $("step2").classList.add("show");
  document.querySelector(".sheet.add").classList.add("wide");
  $("submitBtn").textContent = item ? "Änderungen speichern" : "Zur Sammlung hinzufügen";
  $("backBtn").style.display = item ? "none" : "";
  renderStep2();
  // Am Handy nicht von selbst fokussieren, sonst verdeckt die Tastatur gleich das Bild
  if (matchMedia("(pointer:fine)").matches || (d.manual && !d.name)) setTimeout(() => (d.manual && !d.name ? $("mBrand") : ownType === "dupe" ? $("fake") : $("submitBtn")).focus(), 60);
}

function renderStep2() {
  const d = currentDraft();
  $("manualBox").classList.toggle("show", !!(draft.manual || draft.manualNotes));
  $("mNameBox").style.display = draft.manual ? "" : "none";
  $("mNotesLabel").textContent = draft.manual ? "Noten eintragen (mit Komma getrennt)" : "Einzelnoten sind für diesen Duft nicht hinterlegt. Du kannst sie selbst ergänzen.";
  $("pBrand").textContent = d.brand || "Marke";
  $("pName").textContent = d.name || "Neuer Duft";
  const meta = [seasonTags(d.seasons)];
  if (d.daytime) meta.push(`<span class="tag">${d.daytime === "Nacht" ? I.moon : I.sun}${esc(d.daytime)}</span>`);
  if (d.family) meta.push(`<span class="tag">${esc(d.family)}</span>`);
  $("pMeta").innerHTML = meta.join("");
  $("pDesc").textContent = d.description || "";
  $("pPyr").innerHTML = pyramid(d);
  $("pPyr").style.display = (draft.manual || draft.manualNotes) && !(d.top.length + d.heart.length + d.base.length) ? "none" : "";

  const custom = $("mImg").value.trim();
  const img = custom || chosenImg;
  $("pImg").style.backgroundImage = img ? `url("${px(img)}")` : "";
  const cands = d.brand && d.name ? [...new Set([d.fragrantica, ...bingCandidates(d.brand, d.name)].filter(Boolean))] : [];
  if (chosenImg && !cands.includes(chosenImg)) cands.unshift(chosenImg);
  $("picks").innerHTML = cands.slice(0, 7).map((u, i) => `<button type="button" data-u="${esc(u)}" class="${u === img ? "on" : ""}" aria-label="Bild ${i + 1} wählen" aria-pressed="${u === img}" style="background-image:url('${esc(px(u))}')"></button>`).join("");
  document.querySelectorAll("#ownType button").forEach(b => { b.classList.toggle("on", b.dataset.v === ownType); b.setAttribute("aria-pressed", b.dataset.v === ownType); });
  $("fake").style.display = ownType === "dupe" ? "" : "none";
}

$("picks").addEventListener("click", e => { const u = e.target.dataset.u; if (u) { chosenImg = u; $("mImg").value = ""; renderStep2(); } });
["mBrand", "mName", "mTop", "mHeart", "mBase", "mImg"].forEach(id => $(id).addEventListener("input", () => {
  if (draft?.manual && (id === "mBrand" || id === "mName")) chosenImg = imgFor($("mBrand").value, $("mName").value);
  renderStep2();
}));
$("ownType").addEventListener("click", e => { const v = e.target.dataset.v; if (v) { ownType = v; renderStep2(); if (v === "dupe") $("fake").focus(); } });
document.querySelectorAll("[data-step]").forEach(b => b.onclick = () => { $("worn").value = Math.max(0, (+$("worn").value || 0) + +b.dataset.step); });
$("backBtn").onclick = () => showStep1();
$("cancel").onclick = $("qCancel").onclick = () => closeOv("addOverlay");

$("step2").addEventListener("submit", e => {
  e.preventDefault();
  const d = currentDraft();
  if (!d.brand || !d.name) { toast("Bitte Marke und Duft angeben"); return; }
  const img = $("mImg").value.trim() || chosenImg || imgFor(d.brand, d.name);
  S.imgChoice[pkey(d.brand, d.name)] = img;
  const worn = Math.max(0, parseInt($("worn").value) || 0);
  const data = {
    brand: d.brand, name: d.name, top: d.top, heart: d.heart, base: d.base, seasons: d.seasons,
    description: d.description || "", family: d.family || "", year: d.year || null, perfumer: d.perfumer || "", daytime: d.daytime || "",
    accords: d.accords || [], gender: d.gender || "", fragranticaId: d.fragranticaId || null, votes: d.votes || 0, rating: d.rating || 0,
    fake: ownType === "dupe" ? $("fake").value.trim() : "", img,
  }, old = editId && S.items.find(p => p.id === editId);
  if (old) {
    Object.assign(old, data); setWorn(old, worn);
    toast("Gespeichert");
  } else {
    S.items.unshift({ id: Date.now(), lastWorn: null, worn, ...data });
    S.wish = S.wish.filter(w => w.id !== data.fragranticaId);
    toast(`${display(data)} hinzugefügt`);
  }
  save(); closeOv("addOverlay");
  if (old) openDetail(old.id);
});

function showStep1() {
  draft = null;
  $("step2").classList.remove("show");
  $("step1").style.display = "";
  document.querySelector(".sheet.add").classList.remove("wide");
  searching = false;
  renderResults();
  setTimeout(() => $("q").focus(), 30);
}
export function openAdd() { apiOnline = true; $("q").value = ""; act = 0; openOv("addOverlay"); showStep1(); }
function openEdit(id) {
  const p = S.items.find(x => x.id === id);
  closeOv("detailOverlay"); openOv("addOverlay");
  const known = p.top.length + p.heart.length + p.base.length > 0;
  const fromDb = !!p.fragranticaId || DB.has(pkey(p.brand, p.name));
  openStep2({ ...p, fragrantica: p.fragranticaId ? fimg(p.fragranticaId) : null, manual: !known && !fromDb, manualNotes: !known && fromDb }, p);
}
actions({ add: openAdd, edit: d => openEdit(+d.id) });
