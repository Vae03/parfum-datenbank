// Aktuelles Wetter für den Duftvorschlag. Der Server fragt Open-Meteo ab, damit
// der Wetterdienst weder IP-Adresse noch genauen Standort erhält.
// POST { lat, lon } → auf 0,1° gerundet (ein Raster von rund 10 km), nichts wird gespeichert.
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export async function POST(request) {
  let b; try { b = JSON.parse((await request.text()).slice(0, 200)); } catch { return json({ error: "Ungültiges JSON" }, 400); }
  const [lat, lon] = [b?.lat, b?.lon].map(x => typeof x === "number" ? Math.round(x * 10) / 10 : NaN);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return json({ error: "Standort fehlt" }, 400);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max&forecast_days=1&timezone=auto`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw 0;
    const d = await r.json(), temp = d.current?.temperature_2m;
    if (typeof temp !== "number") throw 0;
    return json({ temp, max: d.daily?.temperature_2m_max?.[0] ?? null, code: d.current.weather_code ?? null });
  } catch { return json({ error: "Wetter gerade nicht verfügbar" }, 502); }
}
