// Duftjahr: Rückblick als kurze Geschichte, letzte Seite lässt sich als Bild teilen
import { profileOf, recap } from "./engine.js";
import { $, S, I, act, bg, display, esc, imgOf, openOv, px, toast } from "./core.js";
import { bloom } from "./profile.js";

/** Vom 1. Dezember bis 31. Januar liegt der Rückblick auf „Heute“ */
export const recapYear = d => S.items.length < 3 ? null : d.getMonth() === 11 ? d.getFullYear() : d.getMonth() === 0 ? d.getFullYear() - 1 : null;
let slides = [], at = 0, data = null, blob = null;
const times = n => n === 1 ? "einmal" : `${n}-mal`;

function build(year) {
  const r = data = recap(S.items, year), top = r.top[0], inYear = r.topBasis === "jahr", basis = inYear ? `${year}` : "insgesamt";
  const colors = r.dna?.accords.map(a => a.color) || ["#f5ab62", "#e56b93", "#97d8ec"], mix = i => `--a1:${colors[i % colors.length]};--a2:${colors[(i + 1) % colors.length]};--a3:${colors[(i + 2) % colors.length]}`;
  slides = [
    `<h2>Dein Duftjahr ${year}</h2><p>${r.count} ${r.count === 1 ? "Duft" : "Düfte"} in deiner Sammlung${r.added ? `, ${r.added === r.count ? "alle" : `${r.added} davon`} neu in diesem Jahr` : ""}.</p>`,
    top && `<i class="st-img" style="${bg(imgOf(top.p))}"></i><p>Dein Duft des Jahres</p><h2>${esc(display(top.p))}</h2><p>${times(top.n)} getragen${inYear ? "" : ", seit du zählst"}</p>`,
    r.top.length > 1 && `<h2>Deine Top ${r.top.length}</h2><ol class="st-top">${r.top.map(x => `<li><i style="${bg(imgOf(x.p))}"></i><span><b>${esc(display(x.p))}</b><small>${times(x.n)} ${inYear ? `in ${basis}` : basis}</small></span></li>`).join("")}</ol>`,
    r.dna && `<h2>Du magst es ${esc(r.dna.type)}</h2>${bloom(r.dna.axes)}`,
    r.dna?.notes.length > 2 && `<p>Diese Noten ziehen sich durch deine Sammlung</p><h2 class="st-notes">${r.dna.notes.slice(0, 5).map(n => `<span>${esc(n.name)}</span>`).join("")}</h2>`,
    `<div class="st-card" id="stCard"></div><button class="btn dark" data-do="recapShare">${I.share}Als Bild teilen</button>`,
  ].filter(Boolean).map((html, i) => ({ html, mix: mix(i) }));
}
function show() {
  const s = slides[at], last = at === slides.length - 1;
  $("recapBox").innerHTML = `<div class="aura story-bg" style="${s.mix}"></div><div class="st-bar" aria-hidden="true">${slides.map((_, i) => `<i class="${i <= at ? "on" : ""}"></i>`).join("")}</div>
    <button class="round-close" data-do="close" aria-label="Schließen">${I.close}</button>
    <button class="st-nav prev" data-do="recapGo" data-n="-1" aria-label="Zurück"${at ? "" : " disabled"}></button><button class="st-nav next" data-do="recapGo" data-n="1" aria-label="Weiter"${last ? " disabled" : ""}></button>
    <div class="st-body" aria-live="polite">${s.html}</div>`;
  if (last) picture().then(b => { blob = b; const c = $("stCard"); if (c) { const img = new Image(); img.alt = `Duftjahr ${data.year} als Bild`; img.src = URL.createObjectURL(b); img.onload = () => URL.revokeObjectURL(img.src); c.replaceChildren(img); } }).catch(() => toast("Das Bild ließ sich nicht erstellen"));
}

/** Dunkle Duftfarben so weit aufhellen, dass schwarze Schrift darauf lesbar bleibt */
const light = hex => { let c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); while (.3 * c[0] + .59 * c[1] + .11 * c[2] < 160) c = c.map(x => x + (255 - x) * .1); return "#" + c.map(x => Math.round(x).toString(16).padStart(2, "0")).join(""); };

// ---------- Bild zum Teilen (1080 × 1920) ----------
const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.crossOrigin = "anonymous"; i.src = px(src); });
async function picture() {
  const c = Object.assign(document.createElement("canvas"), { width: 1080, height: 1920 }), g = c.getContext("2d"), font = getComputedStyle(document.body).fontFamily;
  const col = (data.top[0] ? profileOf(data.top[0].p).colors : ["#f5ab62", "#e56b93", "#97d8ec"]).map(light);
  g.fillStyle = "#fff"; g.fillRect(0, 0, 1080, 1920);
  [[200, 260, 1100, col[0]], [980, 700, 1000, col[1]], [260, 1700, 1100, col[2]]].forEach(([x, y, r, k]) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, k); f.addColorStop(1, k + "00"); g.globalAlpha = .8; g.fillStyle = f; g.fillRect(0, 0, 1080, 1920); });
  g.globalAlpha = 1; g.textAlign = "center"; g.fillStyle = "#1c1c1e";
  const text = (t, y, size, weight = 400, max = 920) => { do g.font = `${weight} ${size}px ${font}`; while (g.measureText(t).width > max && (size -= 2) > 20); g.fillText(t, 540, y); };
  text(`Mein Duftjahr ${data.year}`, 210, 84, 700);
  const imgs = await Promise.all(data.top.map(x => loadImg(imgOf(x.p))));
  const draw = (img, x, y, w, h) => { if (!img) return; const s = Math.min(w / img.width, h / img.height); g.globalCompositeOperation = "multiply"; g.drawImage(img, x - img.width * s / 2, y - img.height * s / 2, img.width * s, img.height * s); g.globalCompositeOperation = "source-over"; };
  if (data.top[0]) { draw(imgs[0], 540, 640, 820, 700); text(display(data.top[0].p), 1110, 92, 700); text(`${data.top[0].p.fake ? `${data.top[0].p.brand} ${data.top[0].p.name}, ` : `${data.top[0].p.brand}, `}${times(data.top[0].n)} getragen`, 1180, 42); }
  data.top.slice(1).forEach((x, i) => text(`${i + 2}. ${display(x.p)}`, 1310 + i * 76, 52, 600));
  if (data.dna) { text(`Am liebsten ${data.dna.type}`, 1540, 52, 600); text(data.dna.notes.slice(0, 4).map(n => n.name).join(", "), 1610, 42); }
  text("Duftarchiv", 1800, 40, 600);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), "image/png"));
}
async function share() {
  if (!blob) return toast("Das Bild wird noch erstellt");
  const file = new File([blob], `duftjahr-${data.year}.png`, { type: "image/png" });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== "AbortError") toast("Teilen hat nicht geklappt"); } return; }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); toast("Bild gespeichert");
}
const step = n => { const i = at + n; if (i < 0 || i >= slides.length) return; at = i; show(); };
act({ recap: d => { build(+d.y); at = 0; blob = null; show(); openOv("recapOverlay"); $("recapBox").focus({ preventScroll: true }); }, recapGo: d => step(+d.n), recapShare: share });
document.addEventListener("keydown", e => { if (!$("recapOverlay").classList.contains("show")) return; if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); });
