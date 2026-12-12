import { generateText, Output, gateway, stepCountIs } from "ai";
import { z } from "zod";
import { getRedis, normKey, json } from "../lib/redis.js";

// Sucht Noten, Jahreszeiten und Fragrantica-Bild für JEDEN Duft – per Websuche + KI.
// Ergebnisse werden in Redis gespeichert, damit jeder Duft nur einmal gesucht wird.

const SEASONS = ["Frühling", "Sommer", "Herbst", "Winter"];
const schema = z.object({
  found: z.boolean().describe("false, wenn der Duft nicht eindeutig existiert"),
  brand: z.string().describe("Offizieller Markenname"),
  name: z.string().describe("Offizieller Duftname inkl. Konzentration falls Teil des Namens"),
  year: z.number().nullable(),
  perfumer: z.string().nullable(),
  family: z.string().nullable().describe("Duftfamilie auf Deutsch, z.B. 'Orientalisch-Würzig'"),
  top: z.array(z.string()).describe("Kopfnoten auf Deutsch"),
  heart: z.array(z.string()).describe("Herznoten auf Deutsch"),
  base: z.array(z.string()).describe("Basisnoten auf Deutsch"),
  seasons: z.array(z.enum(SEASONS)).describe("Passende Jahreszeiten"),
  daytime: z.enum(["Tag", "Nacht", "Tag & Nacht"]).nullable(),
  description: z.string().describe("Ein kurzer, schöner Satz auf Deutsch, wie der Duft riecht"),
  fragranticaUrl: z.string().nullable().describe("URL der Fragrantica-Seite des Dufts, falls gefunden"),
});

function fragranticaImage(url) {
  const id = url && url.match(/-(\d+)\.html/)?.[1];
  return id ? `https://fimgs.net/mdimg/perfume/375x500.${id}.jpg` : null;
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const brand = (params.get("brand") || "").trim().slice(0, 80);
  const name = (params.get("name") || "").trim().slice(0, 120);
  const q = (params.get("q") || "").trim().slice(0, 160);
  if (!q && (!brand || !name)) return json({ error: "q oder brand + name erforderlich" }, 400);

  const key = q ? `perfume:q:${normKey(q)}` : `perfume:${normKey(brand)}|${normKey(name)}`;
  const redis = await getRedis().catch(() => null);
  if (redis) {
    const cached = await redis.get(key);
    if (cached) return json({ ...JSON.parse(cached), cached: true });
  }

  try {
    const { output } = await generateText({
      model: "anthropic/claude-sonnet-5-5",
      tools: { perplexity_search: gateway.tools.perplexitySearch({ maxResults: 6 }) },
      stopWhen: stepCountIs(4),
      output: Output.object({ schema }),
      system:
        "Du bist ein Parfum-Experte. Recherchiere den genannten Duft mit der Websuche (am besten Fragrantica, Parfumo oder die Marken-Seite) " +
        "und gib die offizielle Duftpyramide zurück. Übersetze alle Noten ins Deutsche. " +
        "Wenn ein Duft keine Pyramide hat, verteile die Noten sinnvoll. Erfinde nichts: wenn der Duft nicht existiert, setze found=false.",
      prompt: q
        ? `Suchanfrage (Marke und Duft, evtl. abgekürzt oder mit Tippfehlern): ${q}\nFinde den gemeinten Duft.`
        : `Marke: ${brand}\nDuft: ${name}\nSuche z.B. nach "${brand} ${name} fragrantica".`,
    });
    const result = { ...output, image: fragranticaImage(output.fragranticaUrl), source: "ai" };
    if (redis && output.found) {
      const value = JSON.stringify(result);
      await redis.set(key, value);
      await redis.set(`perfume:${normKey(output.brand)}|${normKey(output.name)}`, value);
    }
    return json(result);
  } catch (err) {
    console.error("Lookup fehlgeschlagen", err);
    return json({ error: "Suche fehlgeschlagen" }, 502);
  }
}
