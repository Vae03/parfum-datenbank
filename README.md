# Duftarchiv – Parfum-Datenbank

Deine Parfum-Sammlung mit Originalen und Dupes. Live: **https://parfum-datenbank.vercel.app**

- **~70.000 Düfte von 2.188 Marken** durchsuchbar (Fragrantica-Daten): Kopf-, Herz- und Basisnote (auf Deutsch), Duftrichtung, Jahreszeit, Tag/Nacht, Jahr, Parfümeur, Bewertung und Originalbild
- Dupe-Name optional – oder als „Original“ markieren
- Trage-Zähler, „zuletzt getragen“, Tagesempfehlung passend zur Jahreszeit
- Apple-Stil, hell und dunkel nach Systemeinstellung, Raster- und Listenansicht, Detailansicht
- Sync zwischen Geräten über einen eigenen Sync-Code (Redis), Export/Import als JSON
- Vercel Web Analytics + Speed Insights

## Aufbau

| Datei | Zweck |
|---|---|
| `index.html`, `styles.css`, `app.js` | Oberfläche |
| `api/search.js` | Suche in `data/perfumes.json` |
| `api/collection.js` | Sammlung speichern/laden (Sync) |
| `api/keepalive.js` | Täglicher Zeitstempel, damit Redis die Datenbank nicht wegen Inaktivität löscht |
| `scripts/build-db.mjs` | baut `data/perfumes.json` aus den Fragrantica-CSV-Dateien |
| `scripts/de.mjs` | deutsche Übersetzungen der Noten und Duftrichtungen |
| `perfumes.js` | kleine Offline-Liste als Rückfall, falls die API nicht erreichbar ist |

## Datenbank neu bauen

```bash
node scripts/build-db.mjs <Ordner mit fra_perfumes.csv und fra_cleaned.csv>
```

Datenquelle: Fragrantica-Datensätze (fra_perfumes.csv, fra_cleaned.csv), u.a. auf GitHub/Kaggle veröffentlicht. Stand der Daten: ca. 2024 – ganz neue Düfte können fehlen und lassen sich in der App selbst eintragen.
