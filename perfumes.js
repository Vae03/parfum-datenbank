// Wissensbasis bekannter Originale: Duftpyramide + Jahreszeiten.
// Format: P(Marke, Name, Kopf, Herz, Basis, Jahreszeiten) – Listen mit ";" getrennt.
// Angaben nach bestem Wissen, bitte bei Bedarf gegenprüfen und gern ergänzen.
const PERFUME_LIST = [];
function P(brand, name, top, heart, base, seasons) {
  const s = x => x.split(";").map(v => v.trim()).filter(Boolean);
  PERFUME_LIST.push({ brand, name, top: s(top), heart: s(heart), base: s(base), seasons: s(seasons) });
}

// ---- Xerjoff ----
P("Xerjoff", "Naxos", "Lavendel;Bergamotte;Zitrone", "Honig;Zimt;Cashmeran;Jasmin", "Tabakblatt;Tonkabohne;Vanille", "Herbst;Winter");
P("Xerjoff", "Erba Pura", "Sizilianische Orange;Zitrone;Bergamotte", "Früchte", "Weißer Moschus;Vanille;Amber", "Frühling;Sommer");
P("Xerjoff", "Alexandria II", "Rosenholz;Lavendel;Zimt;Apfel", "Rose;Zeder;Maiglöckchen", "Oud;Amber;Vanille;Moschus;Sandelholz", "Herbst;Winter");
P("Xerjoff", "Torino21", "Minze;Zitrone;Basilikum", "Lavendel;Thymian", "Moschus;Holznoten", "Frühling;Sommer");

// ---- Creed ----
P("Creed", "Aventus", "Ananas;Bergamotte;Schwarze Johannisbeere;Apfel", "Birke;Patchouli;Jasmin;Rose", "Moschus;Eichenmoos;Ambroxan;Vanille", "Frühling;Sommer;Herbst");
P("Creed", "Green Irish Tweed", "Zitronenverbene;Iris", "Veilchenblatt", "Ambergris;Sandelholz", "Frühling;Sommer");
P("Creed", "Silver Mountain Water", "Bergamotte;Mandarine", "Grüner Tee;Schwarze Johannisbeere", "Moschus;Petitgrain;Sandelholz;Galbanum", "Frühling;Sommer");

// ---- Dior ----
P("Dior", "Sauvage", "Kalabrische Bergamotte;Pfeffer", "Sichuan-Pfeffer;Lavendel;Rosa Pfeffer;Vetiver;Patchouli;Geranie;Elemi", "Ambroxan;Zeder;Labdanum", "Frühling;Sommer;Herbst");
P("Dior", "Sauvage EDP", "Bergamotte", "Sichuan-Pfeffer;Lavendel;Sternanis;Muskatnuss", "Ambroxan;Vanille", "Frühling;Herbst;Winter");
P("Dior", "Sauvage Elixir", "Muskatnuss;Zimt;Kardamom;Grapefruit", "Lavendel", "Lakritz;Sandelholz;Amber;Patchouli;Vetiver", "Herbst;Winter");
P("Dior", "Fahrenheit", "Muskatnuss;Lavendel;Zitrone;Mandarine;Bergamotte", "Veilchenblatt;Geißblatt;Jasmin;Zeder", "Leder;Vetiver;Patchouli;Moschus", "Herbst;Winter");
P("Dior", "Dior Homme Intense", "Lavendel", "Iris;Ambrette;Birne", "Vetiver;Zeder", "Herbst;Winter;Frühling");

// ---- Chanel ----
P("Chanel", "Bleu de Chanel", "Grapefruit;Zitrone;Minze;Rosa Pfeffer", "Ingwer;Muskatnuss;Jasmin;Iso E Super", "Weihrauch;Vetiver;Zeder;Sandelholz;Patchouli;Labdanum", "Frühling;Sommer;Herbst");
P("Chanel", "Allure Homme Sport", "Orange;Meeresnoten;Aldehyde", "Pfeffer;Neroli;Zeder", "Tonkabohne;Vanille;Weißer Moschus;Amber;Vetiver", "Frühling;Sommer");
P("Chanel", "Coco Mademoiselle", "Orange;Mandarine;Bergamotte;Orangenblüte", "Rose;Jasmin;Mimose;Ylang-Ylang", "Patchouli;Vetiver;Vanille;Moschus", "Frühling;Herbst");

// ---- Yves Saint Laurent ----
P("Yves Saint Laurent", "Y EDP", "Apfel;Ingwer;Bergamotte", "Salbei;Wacholderbeere;Geranie", "Amberholz;Tonkabohne;Zeder;Vetiver;Weihrauch", "Frühling;Herbst");
P("Yves Saint Laurent", "La Nuit de L'Homme", "Kardamom", "Lavendel;Zeder;Bergamotte", "Vetiver;Kümmel", "Herbst;Winter");
P("Yves Saint Laurent", "Libre", "Lavendel;Mandarine;Schwarze Johannisbeere;Petitgrain", "Lavendel;Orangenblüte;Jasmin", "Vanille;Moschus;Zeder;Ambergris", "Herbst;Frühling");
P("Yves Saint Laurent", "Black Opium", "Birne;Rosa Pfeffer;Orangenblüte", "Kaffee;Jasmin;Bittermandel;Lakritz", "Vanille;Patchouli;Zeder;Kaschmirholz", "Herbst;Winter");

// ---- Jean Paul Gaultier ----
P("Jean Paul Gaultier", "Le Male", "Lavendel;Minze;Kardamom;Bergamotte;Beifuß", "Zimt;Orangenblüte;Kümmel", "Vanille;Tonkabohne;Amber;Sandelholz;Zeder", "Herbst;Winter");
P("Jean Paul Gaultier", "Le Male Le Parfum", "Kardamom", "Lavendel;Iris", "Vanille;Holznoten", "Herbst;Winter");
P("Jean Paul Gaultier", "Le Male Elixir", "Lavendel;Minze", "Vanille;Benzoe", "Honig;Tonkabohne;Tabak", "Herbst;Winter");
P("Jean Paul Gaultier", "Ultra Male", "Birne;Lavendel;Minze;Bergamotte;Zitrone", "Zimt;Salbei;Kümmel", "Vanille;Amber;Zeder;Patchouli", "Herbst;Winter");
P("Jean Paul Gaultier", "Le Beau", "Bergamotte", "Kokosnuss", "Tonkabohne", "Frühling;Sommer");
P("Jean Paul Gaultier", "Le Beau Le Parfum", "Ananas;Iris;Zypresse", "Kokosnuss", "Tonkabohne;Sandelholz;Amber", "Frühling;Sommer");
P("Jean Paul Gaultier", "Scandal Pour Homme", "Mandarine;Muskatellersalbei", "Karamell", "Tonkabohne;Vetiver", "Herbst;Winter");
P("Jean Paul Gaultier", "Scandal", "Blutorange;Mandarine", "Honig;Gardenie;Orangenblüte;Jasmin", "Bienenwachs;Patchouli;Karamell;Lakritz", "Herbst;Winter");
P("Jean Paul Gaultier", "La Belle", "Birne;Bergamotte", "Vanille", "Tonkabohne;Holznoten", "Herbst;Winter");

// ---- Armani ----
P("Armani", "Acqua di Giò", "Limette;Zitrone;Bergamotte;Orange;Mandarine;Neroli", "Meeresnoten;Jasmin;Rosmarin;Pfirsich;Freesie;Koriander", "Weißer Moschus;Zeder;Eichenmoos;Patchouli;Amber", "Frühling;Sommer");
P("Armani", "Acqua di Giò Profumo", "Meeresnoten;Bergamotte", "Rosmarin;Salbei;Geranie", "Weihrauch;Patchouli", "Frühling;Sommer");
P("Armani", "Stronger With You Intensely", "Rosa Pfeffer;Wacholder;Mandarine", "Toffee;Zimt;Lavendel;Salbei", "Vanille;Tonkabohne;Amber;Wildleder", "Herbst;Winter");
P("Armani", "Code", "Bergamotte;Zitrone", "Sternanis;Olivenblüte;Guajakholz", "Tonkabohne;Leder;Tabak", "Herbst;Winter");
P("Armani", "Sì", "Schwarze Johannisbeere", "Rose;Freesie", "Vanille;Patchouli;Ambroxan;Holznoten", "Herbst;Winter");

// ---- Paco Rabanne / Versace / Prada / Boss / Azzaro / Hermès ----
P("Paco Rabanne", "1 Million", "Grapefruit;Minze;Blutorange", "Rose;Zimt;Gewürze", "Leder;Holznoten;Amber;Patchouli", "Herbst;Winter");
P("Paco Rabanne", "Invictus", "Meeresnoten;Grapefruit;Mandarine", "Lorbeer;Jasmin", "Ambergris;Guajakholz;Eichenmoos;Patchouli", "Frühling;Sommer");
P("Versace", "Eros", "Minze;Grüner Apfel;Zitrone", "Tonkabohne;Ambroxan;Geranie", "Vanille;Vetiver;Eichenmoos;Zeder", "Herbst;Winter;Frühling");
P("Versace", "Dylan Blue", "Bergamotte;Grapefruit;Feigenblatt;Wassernoten", "Veilchenblatt;Ambroxan;Schwarzer Pfeffer;Patchouli", "Moschus;Tonkabohne;Safran;Weihrauch", "Frühling;Sommer");
P("Prada", "Luna Rossa Carbon", "Bergamotte;Pfeffer", "Lavendel;Metallische Noten;Wassernoten", "Ambroxan;Patchouli", "Frühling;Sommer;Herbst");
P("Prada", "L'Homme", "Neroli;Schwarzer Pfeffer;Kardamom", "Iris;Veilchen;Geranie", "Amber;Zeder;Patchouli;Sandelholz", "Frühling;Herbst");
P("Hugo Boss", "Boss Bottled", "Apfel;Pflaume;Bergamotte;Zitrone", "Zimt;Mahagoni;Nelke;Geranie", "Vanille;Sandelholz;Zeder;Vetiver", "Herbst;Winter");
P("Azzaro", "The Most Wanted Parfum", "Ingwer", "Holznoten", "Bourbon-Vanille", "Herbst;Winter");
P("Hermès", "Terre d'Hermès", "Orange;Grapefruit", "Pfeffer;Geranie;Feuerstein", "Vetiver;Zeder;Patchouli;Benzoe", "Frühling;Herbst");

// ---- Damen-Klassiker ----
P("Lancôme", "La Vie est Belle", "Schwarze Johannisbeere;Birne", "Iris;Jasmin;Orangenblüte", "Praline;Vanille;Patchouli;Tonkabohne", "Herbst;Winter");
P("Mugler", "Angel", "Melone;Kokosnuss;Mandarine;Bergamotte;Zuckerwatte", "Honig;Aprikose;Brombeere;Pflaume;Jasmin;Rose", "Patchouli;Schokolade;Karamell;Vanille;Tonkabohne", "Herbst;Winter");
P("Mugler", "Alien", "Jasmin", "Kaschmirholz", "Weißer Amber", "Herbst;Winter");
P("Viktor&Rolf", "Flowerbomb", "Tee;Bergamotte;Osmanthus", "Jasmin;Rose;Orchidee;Freesie", "Patchouli;Moschus", "Frühling;Herbst");
P("Viktor&Rolf", "Spicebomb Extreme", "Schwarzer Pfeffer;Kreuzkümmel", "Tabak;Zimt;Lavendel", "Vanille;Bourbon", "Herbst;Winter");
P("Valentino", "Donna Born in Roma", "Schwarze Johannisbeere;Rosa Pfeffer;Bergamotte", "Jasmin", "Vanille;Cashmeran;Guajakholz", "Herbst;Winter");
P("Ariana Grande", "Cloud", "Lavendel;Birne;Bergamotte", "Kokos-Sahne;Praline;Vanille-Orchidee", "Moschus;Holznoten", "Herbst;Frühling");

// ---- Nische ----
P("Parfums de Marly", "Layton", "Apfel;Lavendel;Bergamotte;Mandarine", "Geranie;Veilchen;Jasmin", "Vanille;Kardamom;Sandelholz;Pfeffer;Patchouli;Guajakholz", "Herbst;Winter");
P("Parfums de Marly", "Herod", "Zimt;Pfeffer", "Tabakblatt;Weihrauch;Osmanthus;Labdanum", "Vanille;Iso E Super;Moschus;Zeder;Vetiver", "Herbst;Winter");
P("Parfums de Marly", "Pegasus", "Heliotrop;Kreuzkümmel;Bergamotte", "Bittermandel;Lavendel;Jasmin", "Vanille;Sandelholz;Amber", "Herbst;Winter");
P("Parfums de Marly", "Althaïr", "Orangenblüte;Bergamotte;Zimt;Kardamom", "Vanille;Praline", "Guajakholz;Ambroxan;Moschus", "Herbst;Winter");
P("Parfums de Marly", "Greenley", "Apfel;Bergamotte;Mandarine", "Zeder;Veilchen", "Cashmeran;Moschus;Eichenmoos", "Frühling;Sommer");
P("Parfums de Marly", "Delina", "Litschi;Rhabarber;Bergamotte;Muskatnuss", "Türkische Rose;Pfingstrose;Vanille", "Cashmeran;Weihrauch;Vetiver", "Frühling");
P("Maison Francis Kurkdjian", "Baccarat Rouge 540", "Safran;Jasmin", "Amberholz;Ambergris", "Tannenharz;Zeder", "Herbst;Winter;Frühling");
P("Maison Francis Kurkdjian", "Grand Soir", "Labdanum", "Benzoe", "Tonkabohne;Vanille;Amber", "Herbst;Winter");
P("Tom Ford", "Tobacco Vanille", "Tabakblatt;Gewürze", "Vanille;Kakao;Tonkabohne;Tabakblüte", "Getrocknete Früchte;Holznoten", "Herbst;Winter");
P("Tom Ford", "Oud Wood", "Oud;Rosenholz;Kardamom;Pfeffer", "Sandelholz;Vetiver", "Tonkabohne;Vanille;Amber", "Herbst;Winter");
P("Tom Ford", "Lost Cherry", "Schwarzkirsche;Kirschlikör;Bittermandel", "Kirsche;Türkische Rose;Jasmin", "Perubalsam;Tonkabohne;Vanille;Sandelholz;Zeder", "Herbst;Winter");
P("Tom Ford", "Ombré Leather", "Kardamom", "Leder;Jasmin", "Amber;Moos;Patchouli", "Herbst;Winter");
P("Tom Ford", "Tuscan Leather", "Himbeere;Safran;Thymian", "Weihrauch;Jasmin", "Leder;Wildleder;Amber;Holznoten", "Herbst;Winter");
P("Tom Ford", "Noir Extreme", "Kardamom;Muskatnuss;Safran;Mandarine;Neroli", "Kulfi;Rose;Orangenblüte;Jasmin", "Vanille;Amber;Sandelholz", "Winter");
P("Kilian", "Angels' Share", "Cognac", "Zimt;Tonkabohne;Eiche", "Praline;Vanille;Sandelholz", "Herbst;Winter");
P("Kilian", "Love, Don't Be Shy", "Neroli;Bergamotte;Rosa Pfeffer;Koriander", "Orangenblüte;Jasmin;Geißblatt;Iris;Rose", "Marshmallow;Vanille;Karamell;Moschus", "Herbst;Winter");
P("Initio", "Oud for Greatness", "Safran;Muskatnuss;Lavendel", "Oud", "Patchouli;Moschus", "Herbst;Winter");
P("Initio", "Side Effect", "Rum", "Tabak;Zimt", "Vanille", "Herbst;Winter");
P("Le Labo", "Santal 33", "Kardamom;Iris;Veilchen", "Ambrox;Sandelholz;Papyrus", "Zeder;Leder", "Herbst;Frühling");
P("Mancera", "Cedrat Boise", "Zitrone;Bergamotte;Schwarze Johannisbeere", "Patchouli;Jasmin", "Leder;Sandelholz;Vanille;Moschus;Eichenmoos;Zeder", "Frühling;Sommer");
P("Montale", "Intense Cafe", "Rose", "Kaffee", "Vanille;Amber;Moschus", "Herbst;Winter");
P("Nishane", "Hacivat", "Ananas;Grapefruit;Bergamotte", "Zeder;Patchouli;Jasmin", "Eichenmoos;Holznoten", "Frühling;Sommer");
P("Louis Vuitton", "Imagination", "Zitrone;Bergamotte;Orange;Neroli", "Ingwer;Zimt;Neroli", "Schwarzer Tee;Ambroxan;Guajakholz;Weihrauch", "Frühling;Sommer");
P("Louis Vuitton", "Ombre Nomade", "Himbeere", "Oud;Rose;Weihrauch", "Benzoe;Amber", "Herbst;Winter");
P("Maison Margiela", "Jazz Club", "Rosa Pfeffer;Neroli;Zitrone", "Rum;Muskatellersalbei;Vetiver", "Tabakblatt;Vanille;Styrax", "Herbst;Winter");
P("Maison Margiela", "By the Fireplace", "Nelke;Rosa Pfeffer;Orangenblüte", "Kastanie;Guajakholz;Wacholder", "Vanille;Perubalsam;Cashmeran", "Winter");

// Kurzformen für Marken
const BRAND_ALIASES = {
  "jpg": "Jean Paul Gaultier", "gaultier": "Jean Paul Gaultier", "jean paul gautier": "Jean Paul Gaultier",
  "ysl": "Yves Saint Laurent", "saint laurent": "Yves Saint Laurent",
  "pdm": "Parfums de Marly", "marly": "Parfums de Marly",
  "mfk": "Maison Francis Kurkdjian", "kurkdjian": "Maison Francis Kurkdjian",
  "tf": "Tom Ford", "giorgio armani": "Armani", "lv": "Louis Vuitton",
  "margiela": "Maison Margiela", "replica": "Maison Margiela", "boss": "Hugo Boss",
  "rabanne": "Paco Rabanne", "by kilian": "Kilian", "viktor and rolf": "Viktor&Rolf", "viktor & rolf": "Viktor&Rolf",
};

// Heuristik für Jahreszeiten bei manuell eingetragenen Noten
const SEASON_HINTS = {
  "Sommer": ["zitrone", "bergamotte", "grapefruit", "orange", "meer", "minze", "neroli", "limette", "mandarine", "wasser", "salz", "kokos"],
  "Frühling": ["rose", "jasmin", "iris", "veilchen", "maiglöckchen", "grün", "apfel", "birne", "lavendel", "pfingstrose", "feige"],
  "Herbst": ["tabak", "zimt", "leder", "patchouli", "honig", "pfeffer", "kardamom", "oud", "zeder", "muskat", "rum"],
  "Winter": ["vanille", "amber", "tonka", "weihrauch", "oud", "praline", "kakao", "benzoe", "cognac", "harz", "karamell"],
};
