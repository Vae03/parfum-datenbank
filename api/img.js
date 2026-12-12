// Bild-Proxy: Produktbilder werden über diesen Server geladen, damit der Browser
// der Besucher keine Verbindung zu Drittanbietern (Fragrantica-CDN, Bing) aufbaut.
// Nur freigegebene Hosts – kein offener Proxy.
const ALLOWED = [/^fimgs\.net$/, /^tse\d\.mm\.bing\.net$/];
const MAX = 3 * 1024 * 1024;

export async function GET(request) {
  const raw = new URL(request.url).searchParams.get("u") || "";
  let target;
  try { target = new URL(raw); } catch { return fail(400); }
  if (target.protocol !== "https:" || !ALLOWED.some(r => r.test(target.hostname))) return fail(400);

  try {
    const res = await fetch(target, { redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "user-agent": "Mozilla/5.0 (compatible; Duftarchiv-Bildproxy)" } });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !type.startsWith("image/")) return fail(404);
    const buf = await res.arrayBuffer();
    if (buf.byteLength > MAX) return fail(413);
    return new Response(buf, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=604800, immutable",
        "vercel-cdn-cache-control": "max-age=2592000",
        "x-content-type-options": "nosniff",
      },
    });
  } catch { return fail(502); }
}

const fail = status => new Response(null, { status, headers: { "cache-control": "public, max-age=300" } });
