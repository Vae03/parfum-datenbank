# Duftarchiv

Deine Parfum-Sammlung mit Originalen und Dupes, gebaut für den iPhone-Home-Bildschirm. Live: **https://parfum-datenbank.vercel.app**

- **~70.000 Düfte von 2.188 Marken** durchsuchbar (Fragrantica-Daten): Kopf-, Herz- und Basisnote (auf Deutsch), Duftrichtung, Jahreszeit, Tag/Nacht, Jahr, Parfümeur, Bewertung und Originalbild
- Dupe-Name optional – oder als „Original“ markieren
- **Duftberater**: bewertet jeden Duft nach Wetter, Anlass, Tageszeit, Abwechslung und eigenem Geschmack und nennt die Gründe
- **Rückmeldung** am nächsten Tag, die in die folgenden Vorschläge einfließt
- **Entdecken**: ähnliche Düfte aus 13.584 bewerteten Parfums (TF-IDF über Noten und Duftrichtungen), dazu eine **Merkliste**
- **Duell** mit Rangliste (Elo) und **Layering** mit den besten Paaren
- **Tagebuch** mit Kalender, **Duft-DNA**, Füllstand und Kosten pro Tragen
- **Duftjahr**: Jahresrückblick mit Bild zum Teilen
- Läuft offline (Service Worker), hell und dunkel nach Systemeinstellung
- Sync zwischen Geräten über einen eigenen Sync-Code (Redis), Sicherung als JSON
- Vercel Web Analytics + Speed Insights

## Aufbau

| Datei | Zweck |
|---|---|
| `index.html`, `styles.css` | Markup und Gestaltung |
| `app.js` | Start, Bereiche, Einstellungen, Sync-Dialog |
| `today.js`, `collection.js`, `discover.js`, `profile.js`, `detail.js`, `add.js`, `recap.js` | je ein Bereich der Oberfläche |
| `core.js` | Zustand, Speicher, Sync, Wetter, Dialoge, Symbole |
| `engine.js` | Rechenkern ohne DOM: Empfehlung, Duell, Layering, Duft-DNA, Zusammenführen beim Sync |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation und Offline-Betrieb |
| `lib/similar.js`, `api/discover.js` | ähnliche Düfte |
| `api/weather.js` | Wetter über Open-Meteo, Standort auf 0,1° gerundet |
| `api/search.js` | Suche in `data/perfumes.json` |
| `api/collection.js` | Sammlung speichern/laden (Sync) |
| `api/keepalive.js` | Täglicher Zeitstempel, damit Redis die Datenbank nicht wegen Inaktivität löscht |
| `scripts/build-db.mjs` | baut `data/perfumes.json` aus den Fragrantica-CSV-Dateien |
| `scripts/de.mjs` | deutsche Übersetzungen der Noten und Duftrichtungen |
| `perfumes.js` | kleine Offline-Liste als Rückfall, falls die API nicht erreichbar ist |

## Tests

```bash
npm test
```

## Datenbank neu bauen

```bash
node scripts/build-db.mjs <Ordner mit fra_perfumes.csv und fra_cleaned.csv>
```

Datenquelle: Fragrantica-Datensätze (fra_perfumes.csv, fra_cleaned.csv), u.a. auf GitHub/Kaggle veröffentlicht. Stand der Daten: ca. 2024 – ganz neue Düfte können fehlen und lassen sich in der App selbst eintragen.
