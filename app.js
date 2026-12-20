// =====================================================================
//  Duftarchiv – deine Parfum-Sammlung
// =====================================================================
const $ = id => document.getElementById(id);
const KEY = "parfum-db", IMG_KEY = "parfum-img-choice", VIEW_KEY = "parfum-view", THEME_KEY = "parfum-theme", SYNC_KEY = "parfum-sync", STAMP_KEY = "parfum-updated";
const SEASONS = ["Frühling", "Sommer", "Herbst", "Winter"];
const SEASON_ICON = { "Frühling": "🌸", "Sommer": "☀️", "Herbst": "🍂", "Winter": "❄️", "Ganzjährig": "✦" };

// ---------- Speicher ----------
const store = (() => { try { localStorage.setItem("_t", "1"); return localStorage; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => m[k] = v, removeItem: k => delete m[k] }; } })();
let items = JSON.parse(store.getItem(KEY) || "[]").map(p => ({ worn: 0, lastWorn: null, fake: "", ...p }));
let imgChoice = JSON.parse(store.getItem(IMG_KEY) || "{}");
let localStamp = +store.getItem(STAMP_KEY) || 0;

function save({ sync = true } = {}) {
  localStamp = Date.now();
  store.setItem(KEY, JSON.stringify(items));
  store.setItem(IMG_KEY, JSON.stringify(imgChoice));
  store.setItem(STAMP_KEY, localStamp);
  if (sync) pushSoon();
}

// ---------- Hilfen ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const nk = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const split = s => s.split(",").map(x => x.trim()).filter(Boolean);
const pkey = (b, n) => nk(b) + "|" + nk(n);
const DB = new Map(PERFUME_LIST.map(p => [pkey(p.brand, p.name), p]));
const ALIAS = Object.fromEntries(Object.entries(BRAND_ALIASES).map(([k, v]) => [nk(k), v]));
const bing = q => "https://tse1.mm.bing.net/th?q=" + encodeURIComponent(q) + "&w=400&h=500&c=7&rs=1";
const bingCandidates = (b, n) => [
  `"${n}" ${b} eau de parfum`, `${b} ${n} perfume bottle`, `${b} ${n} fragrantica`,
  `${b} ${n} parfum flakon`, `${b} ${n} 100ml`, `${n} ${b} cologne`,
].map(bing);
// Bilder von Drittanbietern laufen über den eigenen Server (/api/img) – Datenschutz
const PROXY_HOSTS = /^https:\/\/(fimgs\.net|tse\d\.mm\.bing\.net)\//;
// ' muss kodiert sein, sonst endet url('…') bei Namen wie Terre d'Hermès zu früh
const px = u => (u && PROXY_HOSTS.test(u) ? "/api/img?u=" + encodeURIComponent(u) : (u || "")).replace(/'/g, "%27");
const imgFor = (b, n, fragrantica) => imgChoice[pkey(b, n)] || fragrantica || bingCandidates(b, n)[0];
const seasonNow = () => ["Winter","Winter","Frühling","Frühling","Frühling","Sommer","Sommer","Sommer","Herbst","Herbst","Herbst","Winter"][new Date().getMonth()];
const display = p => p.fake || p.name;
function guessSeasons(notes) {
  const txt = notes.join(" ").toLowerCase();
  const score = Object.entries(SEASON_HINTS).map(([s, ws]) => [s, ws.filter(w => txt.includes(w)).length]);
  const max = Math.max(...score.map(x => x[1]));
  return max === 0 ? ["Ganzjährig"] : score.filter(x => x[1] >= Math.max(1, max - 1)).map(x => x[0]).sort((a, b) => SEASONS.indexOf(a) - SEASONS.indexOf(b));
}
const pyramid = p => `
  <div><span>Kopf</span>${esc(p.top.join(", ")) || "–"}</div>
  <div><span>Herz</span>${esc(p.heart.join(", ")) || "–"}</div>
  <div><span>Basis</span>${esc(p.base.join(", ")) || "–"}</div>`;
const seasonTags = s => s.map(x => `<span class="tag">${SEASON_ICON[x] || ""} ${esc(x)}</span>`).join("");
const seasonDots = s => `<div class="seasons">${s.map(x => `<span class="s-dot" title="${esc(x)}">${SEASON_ICON[x] || ""}</span>`).join("")}</div>`;
const ago = d => {
  if (!d) return "noch nie";
  const days = Math.floor((Date.now() - d) / 864e5);
  return days <= 0 ? "heute" : days === 1 ? "gestern" : days < 30 ? `vor ${days} Tagen` : new Date(d).toLocaleDateString("de-DE");
};
const I = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  empty: '<svg viewBox="0 0 24 24"><path d="M9 3h6v3H9zM7 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><path d="M5 17h14" stroke-dasharray="2 2"/></svg>',
  refill: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
};
let toastT;
function toast(text, action) {
  const t = $("toast");
  t.textContent = text;
  t.classList.toggle("has-action", !!action);
  if (action) {
    const b = document.createElement("button");
    b.textContent = action.label;
    b.onclick = () => { clearTimeout(toastT); t.classList.remove("show"); action.run(); };
    t.append(b);
  }
  t.classList.add("show"); clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), action ? 5000 : 2200);
}

// ---------- Overlays ----------
let lastFocus = null;
const openOv = id => { if (!document.querySelector(".overlay.show")) { lastFocus = document.activeElement; document.body.style.paddingRight = innerWidth - document.documentElement.clientWidth + "px"; } $(id).classList.add("show"); document.body.style.overflow = "hidden"; };
const closeOv = id => { $(id).classList.remove("show"); if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true }); if (!document.querySelector(".overlay.show")) document.body.style.overflow = document.body.style.paddingRight = ""; };
document.querySelectorAll(".overlay").forEach(o => o.addEventListener("mousedown", e => { if (e.target === o) closeOv(o.id); }));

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
function describe(d) {
  const who = { m: "Herrenduft", w: "Damenduft", u: "Unisex-Duft" }[d.gender] || "Duft";
  const parts = [`${who}${d.year ? ` aus dem Jahr ${d.year}` : ""}`];
  if (d.perfumer) parts.push(`kreiert von ${d.perfumer}`);
  if (d.votes) parts.push(`auf Fragrantica mit ${d.rating.toFixed(2).replace(".", ",")} von 5 bewertet (${d.votes.toLocaleString("de-DE")} Stimmen)`);
  return parts.join(", ") + ".";
}

// =====================================================================
//  Hinzufügen – Schritt 1: Suche
// =====================================================================
let results = [], act = 0, searching = false, searchErr = "", remote = null, remoteQ = "", searchT = null;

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
const STARTERS = [["Dior Sauvage", 31861], ["Creed Aventus", 9828], ["Xerjoff Naxos", 30529], ["Joop! Homme", 1251], ["Parfums de Marly Layton", 39314], ["Tom Ford Tobacco Vanille", 1825]];

function renderResults() {
  const q = $("q").value.trim();
  let found = [], total = 0, head = "";
  if (!q) {
    // Was schon in der Sammlung steht, nicht noch einmal vorschlagen
    results = STARTERS.filter(([, id]) => !items.some(p => p.fragranticaId === id)).map(([q, id]) => ({ type: "suggest", q, img: `https://fimgs.net/mdimg/perfume/375x500.${id}.jpg` }));
    head = results.length ? "Beliebte Düfte zum Hinzufügen" : "";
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
      const sub = [p.year, GENDER[p.gender], (p.seasons || []).map(s => SEASON_ICON[s]).join(" "), notes.length ? notes.join(", ") : (p.accords || []).slice(0, 3).join(", ")].filter(Boolean).join(" · ");
      html += `<div class="${cls}" data-i="${i}">
        <div class="res-img" style="background-image:url('${esc(px(p.image || imgFor(p.brand, p.name)))}')"></div>
        <div class="res-txt"><div class="res-t">${mark(p.name, q)} <span class="muted">· ${mark(p.brand, q)}</span></div>
        <div class="res-s">${esc(sub)}</div></div><kbd>↵</kbd></div>`;
    } else {
      if (found.length) html += `<div class="res-head">Nicht dabei?</div>`;
      html += `<div class="${cls}" data-i="${i}"><div class="res-ai">${I.pen}</div>
        <div class="res-txt"><div class="res-t">„${esc(r.q)}“ selbst eintragen</div><div class="res-s">Marke, Name und Noten manuell – z.B. für ganz neue Düfte</div></div><kbd>↵</kbd></div>`;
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
const draftFromApi = d => {
  const hasNotes = d.top.length + d.heart.length + d.base.length > 0;
  return {
    brand: d.brand, name: d.name, top: d.top, heart: d.heart, base: d.base, accords: d.accords,
    seasons: d.seasons, daytime: d.daytime, year: d.year, perfumer: d.perfumer, gender: d.gender,
    family: (d.accords || []).slice(0, 3).join(", "), description: describe(d),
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

function openStep2(d, item) {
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
  setTimeout(() => (d.manual && !d.name ? $("mBrand") : ownType === "dupe" ? $("fake") : $("submitBtn")).focus(), 60);
}

function renderStep2() {
  const d = currentDraft();
  $("manualBox").classList.toggle("show", !!(draft.manual || draft.manualNotes));
  $("mNameBox").style.display = draft.manual ? "" : "none";
  $("mNotesLabel").textContent = draft.manual ? "Noten eintragen (mit Komma getrennt)" : "Einzelnoten sind für diesen Duft nicht hinterlegt – gern selbst ergänzen (optional)";
  $("pBrand").textContent = d.brand || "Marke";
  $("pName").textContent = d.name || "Neuer Duft";
  const meta = [...(d.seasons || [])].map(s => `<span class="tag">${SEASON_ICON[s] || ""} ${esc(s)}</span>`);
  if (d.daytime) meta.push(`<span class="tag">${d.daytime === "Nacht" ? "🌙" : d.daytime === "Tag" ? "🌤" : "◐"} ${esc(d.daytime)}</span>`);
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
  document.querySelectorAll("#ownType button").forEach(b => b.classList.toggle("on", b.dataset.v === ownType));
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
  imgChoice[pkey(d.brand, d.name)] = img;
  const worn = Math.max(0, parseInt($("worn").value) || 0);
  const data = {
    brand: d.brand, name: d.name, top: d.top, heart: d.heart, base: d.base, seasons: d.seasons,
    description: d.description || "", family: d.family || "", year: d.year || null, perfumer: d.perfumer || "", daytime: d.daytime || "",
    accords: d.accords || [], gender: d.gender || "", fragranticaId: d.fragranticaId || null,
    fake: ownType === "dupe" ? $("fake").value.trim() : "", worn, img,
  };
  if (editId) {
    const old = items.find(p => p.id === editId);
    Object.assign(old, data, { lastWorn: worn > old.worn ? Date.now() : old.lastWorn });
    toast("Gespeichert");
  } else {
    items.unshift({ id: Date.now(), lastWorn: worn > 0 ? Date.now() : null, ...data });
    toast(`${display(data)} hinzugefügt`);
  }
  save(); closeOv("addOverlay"); render();
  if (editId) openDetail(editId);
});

function showStep1() {
  draft = null;
  $("step2").classList.remove("show");
  $("step1").style.display = "";
  document.querySelector(".sheet.add").classList.remove("wide");
  searching = false; searchErr = "";
  renderResults();
  setTimeout(() => $("q").focus(), 30);
}
function openAdd() { $("q").value = ""; act = 0; openOv("addOverlay"); showStep1(); }
function openEdit(id) {
  const p = items.find(x => x.id === id);
  closeOv("detailOverlay"); openOv("addOverlay");
  const known = p.top.length + p.heart.length + p.base.length > 0;
  const fromDb = !!p.fragranticaId || DB.has(pkey(p.brand, p.name));
  openStep2({ ...p, fragrantica: p.fragranticaId ? `https://fimgs.net/mdimg/perfume/375x500.${p.fragranticaId}.jpg` : null, manual: !known && !fromDb, manualNotes: !known && fromDb }, p);
}
$("openAdd").onclick = openAdd;

// =====================================================================
//  Sammlung
// =====================================================================
const noteFilter = new Map();   // nk(Note) -> Anzeigename
let seasonFilter = null, view = store.getItem(VIEW_KEY) || "grid", todaySkip = 0;

function wear(id, delta) {
  const p = items.find(x => x.id === id);
  if (!p || (delta < 0 && p.worn === 0)) return;
  p.worn += delta;
  if (delta > 0) p.lastWorn = Date.now();
  save(); render();
  if ($("detailOverlay").classList.contains("show")) openDetail(id);
  document.querySelectorAll(`[data-count="${id}"]`).forEach(el => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); });
  if (delta > 0) toast(`${display(p)} · ${p.worn}× getragen`);
}
// Sofort löschen – mit „Rückgängig“ im Hinweis
function del(id) {
  const i = items.findIndex(x => x.id === id); if (i < 0) return;
  const [p] = items.splice(i, 1);
  save(); closeOv("detailOverlay"); render();
  toast(`„${display(p)}“ entfernt`, { label: "Rückgängig", run: () => { items.splice(Math.min(i, items.length), 0, p); save(); render(); toast("Wiederhergestellt"); } });
}
// Leer gegangen → ausgegraut ganz unten; nachgekauft → wieder normal
function setEmpty(id, empty) {
  const p = items.find(x => x.id === id); if (!p) return;
  if (empty) { p.empty = Date.now(); }
  else { delete p.empty; p.bought = (p.bought || 1) + 1; }
  save(); render();
  if ($("detailOverlay").classList.contains("show")) openDetail(id);
  toast(empty ? `${display(p)} ist leer – steht jetzt unten` : `${display(p)} nachgekauft · ${p.bought}. Flasche`,
    empty ? { label: "Rückgängig", run: () => { delete p.empty; save(); render(); if ($("detailOverlay").classList.contains("show")) openDetail(id); } } : null);
}
const cornerBtns = p => `<div class="corner" onclick="event.stopPropagation()">
  ${p.empty ? "" : `<button onclick="setEmpty(${p.id},true)" title="Leer gegangen" aria-label="Als leer markieren">${I.empty}</button>`}
  <button class="x" onclick="del(${p.id})" title="Aus der Sammlung entfernen" aria-label="Entfernen">${I.close}</button></div>`;
const refillBtn = p => `<button class="refill" onclick="event.stopPropagation();setEmpty(${p.id},false)">${I.refill}Nachgekauft</button>`;

const quick = p => `<div class="quick" onclick="event.stopPropagation()">
  <button onclick="wear(${p.id},-1)" title="Einmal abziehen" aria-label="Einmal abziehen">${I.minus}</button>
  <b data-count="${p.id}">${p.worn}</b>
  <button class="plus" onclick="wear(${p.id},1)" title="Heute getragen" aria-label="Heute getragen">${I.plus}</button></div>`;
const dupeLine = p => p.fake ? `Dupe: <b>${esc(p.fake)}</b>` : `Original`;

function renderToday() {
  const s = seasonNow();
  const active = items.filter(p => !p.empty);
  const pool = active.filter(p => p.seasons.includes(s));
  const cands = (pool.length ? pool : active).slice().sort((a, b) => (a.lastWorn || 0) - (b.lastWorn || 0));
  if (!cands.length) { $("today").classList.remove("show"); return; }
  const p = cands[todaySkip % cands.length];
  $("today").classList.add("show");
  $("tImg").style.backgroundImage = `url('${px(p.img)}')`;
  $("tLabel").textContent = `Empfehlung für heute · ${SEASON_ICON[s]} ${s}`;
  $("tName").textContent = display(p);
  $("tSub").textContent = `${p.fake ? `${p.brand} ${p.name}` : p.brand} · ${p.lastWorn ? "zuletzt " + ago(p.lastWorn) : p.worn ? p.worn + "× getragen" : "noch nie getragen"}`;
  $("tWear").onclick = () => wear(p.id, 1);
  $("tOther").style.display = cands.length > 1 ? "" : "none";
}
$("tOther").onclick = () => { todaySkip++; renderToday(); };

// ---------- Noten-Filter ----------
const notesOf = p => new Set([...p.top, ...p.heart, ...p.base].map(nk).filter(Boolean));
// „Tabak“ trifft auch „Tabakblatt“, „Weißer Moschus“ trifft „Moschus“ usw.
const noteHit = (s, k) => { for (const n of s) if (n.includes(k)) return true; return false; };
const hasAllNotes = (p, extra) => { const keys = [...noteFilter.keys(), ...(extra ? [extra] : [])]; if (!keys.length) return true; const s = notesOf(p); return keys.every(k => noteHit(s, k)); };
function renderNotes(base) {
  // base = Düfte nach Textsuche + Jahreszeit; Zähler = Treffer, wenn man diese Note zusätzlich ankreuzt
  const names = new Map(), cnt = new Map();
  items.forEach(p => [...p.top, ...p.heart, ...p.base].forEach(n => { const k = nk(n); if (k && !names.has(k)) names.set(k, n); }));
  const matching = base.filter(p => hasAllNotes(p));
  for (const k of names.keys()) cnt.set(k, matching.filter(p => noteHit(notesOf(p), k)).length);
  const f = nk($("noteSearch").value);
  const all = [...names.entries()]
    .filter(([k, n]) => !f || k.includes(f))
    .sort((x, y) => noteFilter.has(y[0]) - noteFilter.has(x[0]) || (cnt.get(y[0]) || 0) - (cnt.get(x[0]) || 0) || x[1].localeCompare(y[1], "de"));
  $("noteList").innerHTML = all.length ? all.map(([k, n]) => {
    const on = noteFilter.has(k), c = cnt.get(k) || 0;
    return `<label class="np-item${on ? " on" : ""}${!on && !c ? " off" : ""}"><input type="checkbox" value="${esc(k)}" data-n="${esc(n)}"${on ? " checked" : ""}${!on && !c ? " disabled" : ""}><span>${esc(n)}</span><em>${c}</em></label>`;
  }).join("") : `<div class="np-empty">${names.size ? "Keine Note gefunden." : "Noch keine Noten in deiner Sammlung."}</div>`;
  $("notesCount").textContent = noteFilter.size ? " · " + noteFilter.size : "";
  $("notesBtn").classList.toggle("on", noteFilter.size > 0);
  $("noteTags").innerHTML = noteFilter.size ? [...noteFilter].map(([k, n]) => `<button class="note-tag" data-k="${esc(k)}" title="Filter entfernen">${esc(n)}<span aria-hidden="true">×</span></button>`).join("") + `<button class="link" data-clear>Alle entfernen</button>` : "";
}

function render() {
  const q = nk($("search").value);
  const base = items.filter(p =>
    (!q || nk([p.fake, p.name, p.brand, ...p.top, ...p.heart, ...p.base].join(" ")).includes(q)) &&
    (!seasonFilter || p.seasons.includes(seasonFilter)));
  const list = base.filter(p => hasAllNotes(p));
  renderNotes(base);
  const sorters = {
    new: (a, b) => b.id - a.id, worn: (a, b) => b.worn - a.worn,
    last: (a, b) => (b.lastWorn || 0) - (a.lastWorn || 0),
    az: (a, b) => display(a).localeCompare(display(b), "de"),
    brand: (a, b) => a.brand.localeCompare(b.brand, "de") || a.name.localeCompare(b.name, "de"),
  };
  list.sort((a, b) => (!!a.empty - !!b.empty) || sorters[$("sort").value](a, b));   // leere immer ganz unten

  $("sCount").textContent = items.filter(p => !p.empty).length;
  $("sWorn").textContent = items.reduce((s, p) => s + p.worn, 0);
  const fav = [...items].sort((a, b) => b.worn - a.worn)[0];
  $("sFav").textContent = fav?.worn ? display(fav) : "";
  $("sFavBox").hidden = !fav?.worn;
  $("vGrid").classList.toggle("on", view === "grid");
  $("vList").classList.toggle("on", view === "list");
  renderToday();

  if (!items.length) {
    $("list").className = "";
    $("list").innerHTML = `<div class="empty"><h3>Noch ganz leer.</h3>Füge deinen ersten Duft hinzu – Noten, Jahreszeit und Bild kommen automatisch.<br><button class="btn primary" onclick="openAdd()">${I.plus}Ersten Duft hinzufügen</button></div>`;
    return;
  }
  if (!list.length) { $("list").className = ""; $("list").innerHTML = `<div class="empty">${noteFilter.size ? `Kein Duft enthält ${[...noteFilter.values()].map(esc).join(" + ")}.` : "Keine Treffer."}</div>`; return; }

  if (view === "grid") {
    $("list").className = "grid";
    $("list").innerHTML = list.map((p, i) => `
      <article class="card${p.empty ? " is-empty" : ""}" onclick="openDetail(${p.id})">
        ${p.empty ? `<span class="badge">Leer</span>` : ""}
        ${cornerBtns(p)}
        <div class="card-img" style="background-image:url('${esc(px(p.img))}')"></div>
        <div class="card-body">
          <div class="brand">${esc(p.brand)}</div>
          <button class="name" onclick="event.stopPropagation();openDetail(${p.id})">${esc(p.name)}</button>
          <div class="dupe">${dupeLine(p)}</div>
          <div class="card-foot">${seasonDots(p.seasons)}${p.empty ? refillBtn(p) : quick(p)}</div>
        </div>
      </article>`).join("");
  } else {
    $("list").className = "rows";
    $("list").innerHTML = list.map((p, i) => `
      <div class="row${p.empty ? " is-empty" : ""}" onclick="openDetail(${p.id})">
        <div class="row-img" style="background-image:url('${esc(px(p.img))}')"></div>
        <div><div class="brand">${esc(p.brand)}</div><button class="name" onclick="event.stopPropagation();openDetail(${p.id})">${esc(p.name)}</button></div>
        <div class="dupe col-dupe">${dupeLine(p)}</div>
        <div class="last">${p.empty ? "leer seit " + ago(p.empty).replace(/^vor /, "") : p.worn && !p.lastWorn ? "" : ago(p.lastWorn)}</div>
        ${p.empty ? refillBtn(p) : quick(p)}
        ${cornerBtns(p)}
      </div>`).join("");
  }
}

// ---------- Detail ----------
function openDetail(id) {
  const p = items.find(x => x.id === id); if (!p) return;
  const facts = [
    p.seasons.length && ["Jahreszeit", p.seasons.map(s => SEASON_ICON[s] + " " + s).join(", ")],
    p.accords?.length && ["Duftrichtung", p.accords.slice(0, 4).join(", ")],
    p.daytime && ["Tageszeit", p.daytime],
    !p.accords?.length && p.family && ["Duftfamilie", p.family],
    (p.year || p.perfumer) && ["Erschienen", [p.year, p.perfumer].filter(Boolean).join(" · ")],
  ].filter(Boolean);
  $("drawer").innerHTML = `
    <button class="d-close" aria-label="Schließen" onclick="closeOv('detailOverlay')">${I.close}</button>
    <div class="d-img" style="background-image:url('${esc(px(p.img))}')"></div>
    <div class="d-body">
      <div class="eyebrow">${esc(p.brand)}</div>
      <h2>${esc(p.name)}</h2>
      <div class="d-dupe">${p.fake ? `Dein Dupe: <b>${esc(p.fake)}</b>` : "Du hast das Original"}</div>
      ${p.description ? `<p class="pdesc">${esc(p.description)}</p>` : ""}
      ${p.empty ? `<div class="d-empty">${I.empty}<div><b>Leer gegangen</b><small>${ago(p.empty)} · ${p.worn}× getragen</small></div>${refillBtn(p)}</div>` : ""}
      <div class="d-count"><div><b class="d-num" data-count="${p.id}">${p.worn}</b><small>× getragen${p.lastWorn ? " · zuletzt " + ago(p.lastWorn) : ""}${p.bought > 1 ? ` · ${p.bought}. Flasche` : ""}</small></div>${p.empty ? "" : quick(p)}</div>
      <div class="facts">${facts.map(([k, v]) => `<div class="fact"><span>${k}</span>${esc(v)}</div>`).join("")}</div>
      <div class="label">Duftpyramide</div>
      <div class="pyr" style="margin-top:0">${pyramid(p)}</div>
      <div class="d-actions">
        <button class="link" onclick="openEdit(${p.id})">Bearbeiten / Bild ändern</button>
        ${p.empty ? "" : `<button class="link" onclick="setEmpty(${p.id},true)">Leer gegangen</button>`}
        <button class="link danger" onclick="del(${p.id})">Entfernen</button>
      </div>
    </div>`;
  if (!$("detailOverlay").classList.contains("show")) { openOv("detailOverlay"); $("drawer").scrollTop = 0; $("drawer").focus({ preventScroll: true }); }
}

// ---------- Werkzeuge ----------
$("search").addEventListener("input", render);
$("notesBtn").onclick = () => {
  const open = $("notesPanel").hidden; $("notesPanel").hidden = !open; $("notesBtn").setAttribute("aria-expanded", open);
  if (open) $("noteSearch").focus();
};
$("noteSearch").addEventListener("input", render);
$("noteList").addEventListener("change", e => {
  const cb = e.target; if (cb.type !== "checkbox") return;
  cb.checked ? noteFilter.set(cb.value, cb.dataset.n) : noteFilter.delete(cb.value); render();
});
$("noteReset").onclick = () => { noteFilter.clear(); $("noteSearch").value = ""; render(); };
$("noteTags").onclick = e => {
  if (e.target.closest("[data-clear]")) { noteFilter.clear(); return render(); }
  const t = e.target.closest(".note-tag"); if (t) { noteFilter.delete(t.dataset.k); render(); }
};
$("sort").addEventListener("change", render);
$("vGrid").onclick = () => { view = "grid"; store.setItem(VIEW_KEY, view); render(); };
$("vList").onclick = () => { view = "list"; store.setItem(VIEW_KEY, view); render(); };
$("seasonChips").innerHTML = SEASONS.map(s => `<button class="chip" aria-pressed="false" data-s="${s}">${SEASON_ICON[s]} ${s}</button>`).join("");
$("seasonChips").onclick = e => {
  const s = e.target.closest(".chip")?.dataset.s; if (!s) return;
  seasonFilter = seasonFilter === s ? null : s;
  document.querySelectorAll("#seasonChips .chip").forEach(c => { const on = c.dataset.s === seasonFilter; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
  render();
};
$("themeBtn").onclick = () => {
  // Standard ist die Systemeinstellung; gespeichert wird nur eine Abweichung davon
  const root = document.documentElement, sys = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const t = (root.dataset.theme || sys) === "dark" ? "light" : "dark";
  if (t === sys) { delete root.dataset.theme; store.removeItem(THEME_KEY); } else { root.dataset.theme = t; store.setItem(THEME_KEY, t); }
};

// Tastatur: N = hinzufügen, / = suchen, Esc = schließen
document.addEventListener("keydown", e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === "Escape") { const open = [...document.querySelectorAll(".overlay.show")].pop(); if (open) closeOv(open.id); }
  else if (!typing && !document.querySelector(".overlay.show") && (e.key === "n" || e.key === "N")) { e.preventDefault(); openAdd(); }
  else if (!typing && e.key === "/") { e.preventDefault(); $("search").focus(); }
});

// ---------- Export / Import ----------
$("exportBtn").onclick = () => {
  const blob = new Blob([JSON.stringify({ items, imgChoice }, null, 2)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `duftarchiv-${new Date().toISOString().slice(0, 10)}.json` });
  a.click(); URL.revokeObjectURL(a.href);
};
$("importBtn").onclick = () => $("importFile").click();
$("importFile").onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.items)) throw 0;
    if (!confirm(`${data.items.length} Düfte laden? Deine aktuelle Sammlung wird ersetzt.`)) return;
    items = data.items.map(p => ({ worn: 0, lastWorn: null, fake: "", ...p })); imgChoice = data.imgChoice || {};
    save(); render(); toast("Sicherung geladen");
  } catch { alert("Diese Datei ist keine gültige Sicherung."); }
  e.target.value = "";
};

// =====================================================================
//  Sync zwischen Geräten
// =====================================================================
let syncCode = store.getItem(SYNC_KEY) || "", pushT = null;
const setDot = s => { $("syncDot").className = "dot " + (s || ""); };

async function api(method, body) {
  const r = await fetch("/api/collection", { method, headers: { "x-sync-code": syncCode, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Sync nicht verfügbar");
  return d;
}
function pushSoon() {
  if (!syncCode) return;
  clearTimeout(pushT);
  pushT = setTimeout(async () => { try { await api("PUT", { items, imgChoice }); setDot("on"); } catch { setDot("err"); } }, 600);
}
async function pull({ initial = false } = {}) {
  const remote = await api("GET");
  if (remote.items.length && (remote.updatedAt > localStamp || !items.length)) {
    items = remote.items.map(p => ({ worn: 0, lastWorn: null, fake: "", ...p })); imgChoice = remote.imgChoice || {};
    save({ sync: false }); localStamp = remote.updatedAt; store.setItem(STAMP_KEY, localStamp); render();
    if (!initial) toast(`${items.length} Düfte geladen`);
  } else if (items.length) {
    await api("PUT", { items, imgChoice });
  }
  setDot("on");
}
$("syncBtn").onclick = () => {
  $("syncCode").value = syncCode;
  $("syncStatus").textContent = syncCode ? "Verbunden – Änderungen werden automatisch gespeichert." : "";
  openOv("syncOverlay"); setTimeout(() => $("syncCode").focus(), 50);
};
$("syncOn").onclick = async () => {
  const code = $("syncCode").value.trim();
  if (code.length < 8) { $("syncStatus").textContent = "Der Code braucht mindestens 8 Zeichen."; return; }
  syncCode = code; $("syncStatus").textContent = "Verbinde …";
  try { await pull(); store.setItem(SYNC_KEY, code); $("syncStatus").textContent = "Verbunden!"; setTimeout(() => closeOv("syncOverlay"), 600); }
  catch (e) { syncCode = ""; setDot("err"); $("syncStatus").textContent = e.message; }
};
$("syncOff").onclick = () => { syncCode = ""; store.removeItem(SYNC_KEY); setDot(""); closeOv("syncOverlay"); toast("Sync getrennt"); };
$("syncGen").onclick = () => {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint32Array(16));
  $("syncCode").value = [...r].map(x => abc[x % abc.length]).join("").replace(/(.{4})(?!$)/g, "$1-");
  $("syncStatus").textContent = "Code notieren und auf den anderen Geräten genauso eingeben.";
};
$("syncDel").onclick = async () => {
  const code = $("syncCode").value.trim() || syncCode;
  if (code.length < 8) { $("syncStatus").textContent = "Gib zuerst den Sync-Code ein, dessen Daten gelöscht werden sollen."; return; }
  if (!confirm("Die online gespeicherte Sammlung zu diesem Code endgültig löschen? Die Sammlung auf diesem Gerät bleibt erhalten.")) return;
  try {
    const r = await fetch("/api/collection", { method: "DELETE", headers: { "x-sync-code": code } });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Fehler " + r.status);
    if (code === syncCode) { syncCode = ""; store.removeItem(SYNC_KEY); setDot(""); }
    $("syncStatus").textContent = "Online-Daten gelöscht. Sync ist getrennt.";
  } catch (e) { $("syncStatus").textContent = e.message; }
};
$("syncCode").addEventListener("keydown", e => { if (e.key === "Enter") $("syncOn").click(); });

// ---------- Start ----------
render();
if (syncCode) pull({ initial: true }).catch(() => setDot("err"));
