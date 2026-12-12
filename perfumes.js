// Wissensbasis: bekannte Originale mit Duftpyramide und Jahreszeiten.
// Schlüssel = "marke|name" in Kleinbuchstaben. Einfach erweiterbar.
const PERFUME_DB = {
  "xerjoff|naxos": { brand: "Xerjoff", name: "Naxos", top: ["Lavendel", "Bergamotte", "Zitrone"], heart: ["Honig", "Zimt", "Cashmeran", "Jasmin"], base: ["Tabakblatt", "Tonkabohne", "Vanille"], seasons: ["Herbst", "Winter"] },
  "xerjoff|erba pura": { brand: "Xerjoff", name: "Erba Pura", top: ["Sizilianische Orange", "Zitrone", "Bergamotte"], heart: ["Früchte"], base: ["Weißer Moschus", "Vanille", "Amber"], seasons: ["Frühling", "Sommer"] },
  "creed|aventus": { brand: "Creed", name: "Aventus", top: ["Ananas", "Bergamotte", "Schwarze Johannisbeere", "Apfel"], heart: ["Birke", "Patchouli", "Marokkanischer Jasmin", "Rose"], base: ["Moschus", "Eichenmoos", "Ambroxan", "Vanille"], seasons: ["Frühling", "Sommer", "Herbst"] },
  "dior|sauvage": { brand: "Dior", name: "Sauvage", top: ["Kalabrische Bergamotte", "Pfeffer"], heart: ["Sichuan-Pfeffer", "Lavendel", "Rosa Pfeffer", "Vetiver", "Patchouli", "Geranie", "Elemi"], base: ["Ambroxan", "Zeder", "Labdanum"], seasons: ["Frühling", "Sommer", "Herbst"] },
  "dior|sauvage elixir": { brand: "Dior", name: "Sauvage Elixir", top: ["Muskatnuss", "Zimt", "Kardamom", "Grapefruit"], heart: ["Lavendel"], base: ["Lakritz", "Sandelholz", "Amber", "Patchouli", "Vetiver"], seasons: ["Herbst", "Winter"] },
  "chanel|bleu de chanel": { brand: "Chanel", name: "Bleu de Chanel", top: ["Grapefruit", "Zitrone", "Minze", "Rosa Pfeffer"], heart: ["Ingwer", "Muskatnuss", "Jasmin", "Iso E Super"], base: ["Weihrauch", "Vetiver", "Zeder", "Sandelholz", "Patchouli", "Labdanum"], seasons: ["Frühling", "Sommer", "Herbst"] },
  "yves saint laurent|y edp": { brand: "Yves Saint Laurent", name: "Y EDP", top: ["Apfel", "Ingwer", "Bergamotte"], heart: ["Salbei", "Wacholderbeere", "Geranie"], base: ["Amberholz", "Tonkabohne", "Zeder", "Vetiver", "Weihrauch"], seasons: ["Frühling", "Herbst"] },
  "parfums de marly|layton": { brand: "Parfums de Marly", name: "Layton", top: ["Apfel", "Lavendel", "Bergamotte", "Mandarine"], heart: ["Geranie", "Veilchen", "Jasmin"], base: ["Vanille", "Kardamom", "Sandelholz", "Pfeffer", "Patchouli", "Guajakholz"], seasons: ["Herbst", "Winter"] },
  "parfums de marly|herod": { brand: "Parfums de Marly", name: "Herod", top: ["Zimt", "Pfeffer"], heart: ["Tabakblatt", "Weihrauch", "Osmanthus", "Labdanum"], base: ["Vanille", "Iso E Super", "Moschus", "Zeder", "Vetiver"], seasons: ["Herbst", "Winter"] },
  "maison francis kurkdjian|baccarat rouge 540": { brand: "Maison Francis Kurkdjian", name: "Baccarat Rouge 540", top: ["Safran", "Jasmin"], heart: ["Amberholz", "Ambergris"], base: ["Tannenharz", "Zeder"], seasons: ["Herbst", "Winter", "Frühling"] },
  "tom ford|tobacco vanille": { brand: "Tom Ford", name: "Tobacco Vanille", top: ["Tabakblatt", "Gewürze"], heart: ["Vanille", "Kakao", "Tonkabohne", "Tabakblüte"], base: ["Getrocknete Früchte", "Holznoten"], seasons: ["Herbst", "Winter"] },
  "tom ford|oud wood": { brand: "Tom Ford", name: "Oud Wood", top: ["Oud", "Rosenholz", "Kardamom", "Pfeffer"], heart: ["Sandelholz", "Vetiver"], base: ["Tonkabohne", "Vanille", "Amber"], seasons: ["Herbst", "Winter"] },
  "tom ford|lost cherry": { brand: "Tom Ford", name: "Lost Cherry", top: ["Schwarzkirsche", "Kirschlikör", "Bittermandel"], heart: ["Kirsche", "Türkische Rose", "Jasmin"], base: ["Perubalsam", "Tonkabohne", "Vanille", "Sandelholz", "Zeder", "Vetiver"], seasons: ["Herbst", "Winter"] },
  "jean paul gaultier|le male elixir": { brand: "Jean Paul Gaultier", name: "Le Male Elixir", top: ["Lavendel", "Minze"], heart: ["Vanille", "Benzoe"], base: ["Honig", "Tonkabohne", "Tabak"], seasons: ["Herbst", "Winter"] },
  "jean paul gaultier|ultra male": { brand: "Jean Paul Gaultier", name: "Ultra Male", top: ["Birne", "Lavendel", "Minze", "Bergamotte", "Zitrone"], heart: ["Zimt", "Salbei", "Kümmel"], base: ["Vanille", "Amber", "Zeder", "Patchouli"], seasons: ["Herbst", "Winter"] },
  "armani|acqua di gio profumo": { brand: "Armani", name: "Acqua di Giò Profumo", top: ["Meeresnoten", "Bergamotte"], heart: ["Rosmarin", "Salbei", "Geranie"], base: ["Weihrauch", "Patchouli"], seasons: ["Frühling", "Sommer"] },
  "initio|oud for greatness": { brand: "Initio", name: "Oud for Greatness", top: ["Safran", "Muskatnuss", "Lavendel"], heart: ["Oud"], base: ["Patchouli", "Moschus"], seasons: ["Herbst", "Winter"] },
  "kilian|angels' share": { brand: "Kilian", name: "Angels' Share", top: ["Cognac"], heart: ["Zimt", "Tonkabohne", "Eiche"], base: ["Praline", "Vanille", "Sandelholz"], seasons: ["Herbst", "Winter"] },
  "creed|green irish tweed": { brand: "Creed", name: "Green Irish Tweed", top: ["Zitronenverbene", "Iris"], heart: ["Veilchenblatt"], base: ["Ambergris", "Sandelholz"], seasons: ["Frühling", "Sommer"] },
  "louis vuitton|imagination": { brand: "Louis Vuitton", name: "Imagination", top: ["Zitrone", "Kalabrische Bergamotte", "Orange", "Neroli"], heart: ["Ingwer", "Zimt", "Tunesisches Neroli"], base: ["Schwarzer Tee", "Ambroxan", "Guajakholz", "Weihrauch"], seasons: ["Frühling", "Sommer"] },
};

// Heuristik, falls ein Duft nicht in der Datenbank ist und Noten manuell eingegeben werden
const SEASON_HINTS = {
  "Sommer": ["zitrone", "bergamotte", "grapefruit", "orange", "meer", "minze", "neroli", "limette", "mandarine", "aquatisch"],
  "Frühling": ["rose", "jasmin", "iris", "veilchen", "maiglöckchen", "grün", "apfel", "birne", "lavendel", "neroli"],
  "Herbst": ["tabak", "zimt", "leder", "patchouli", "honig", "pfeffer", "kardamom", "oud", "zeder", "muskat"],
  "Winter": ["vanille", "amber", "tonka", "weihrauch", "oud", "praline", "kakao", "benzoe", "cognac", "harz"],
};
