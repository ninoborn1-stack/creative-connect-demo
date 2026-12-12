import type { PhotoName } from "@/components/site/photo";

// Beispielinhalte der interaktiven App-Vorschau. Alle Personen, Events und Studios sind frei erfunden.
// Texte zweisprachig ({ de, en }); Bilder aus assets/photos, Hörproben aus public/audio (selbst erzeugt).
// Die App heißt in der Vorschau wie in brand.ts (APP_NAME); Bubble = Like, Pin = Merken, Match = Zusammenarbeit.

export type L = { de: string; en: string };
export type Kind = "artist" | "music" | "event" | "studio" | "creative";

export type Card = {
  id: string;
  kind: Kind;
  title: string;
  sub: L; // z. B. „Singer-Songwriterin · Köln“
  text: L;
  image: PhotoName;
  tags: string[];
  badge?: L; // z. B. „noch 6 Tage“
  price?: L;
  audio?: string; // /audio/…
  match?: boolean; // Rechts-Swipe („Zusammenarbeiten“) löst Match aus
  fresh?: boolean; // Newcomer, im Modus „Neu entdecken“ zuerst
  likes: number; // Bubbles
};

export const CARDS: Card[] = [
  { id: "mila", kind: "artist", title: "Mila Sternberg", sub: { de: "Singer-Songwriterin · Köln", en: "Singer-songwriter · Cologne" }, text: { de: "Schreibt Songs über Nachtzüge und Hinterhöfe. Sucht Band für Live-Sets.", en: "Writes songs about night trains and backyards. Looking for a live band." }, image: "for-artists", tags: ["Indie", "Live"], match: true, likes: 214 },
  { id: "warehouse", kind: "event", title: "Warehouse Night", sub: { de: "Club · Leipzig · Sa 23:00", en: "Club · Leipzig · Sat 11 pm" }, text: { de: "Fünf DJs, eine Halle, Visuals aus dem Netzwerk.", en: "Five DJs, one hall, visuals from the network." }, image: "card-event", tags: ["Techno", "Club"], badge: { de: "noch 6 Tage", en: "6 days left" }, price: { de: "wenige Tickets", en: "few tickets" }, likes: 532 },
  { id: "nachtfahrt", kind: "music", title: "Nachtfahrt", sub: { de: "Track · Juno Vale · 3:12", en: "Track · Juno Vale · 3:12" }, text: { de: "Erster Release, im Schlafzimmer produziert.", en: "First release, produced in a bedroom." }, image: "card-music", tags: ["Lo-Fi", "Newcomer"], audio: "/audio/preview-1.mp3", fresh: true, likes: 88 },
  { id: "nord", kind: "studio", title: "Studio Nord", sub: { de: "Tonstudio · Hamburg", en: "Recording studio · Hamburg" }, text: { de: "Analoges Pult, Live-Raum, Kaffee inklusive.", en: "Analog desk, live room, coffee included." }, image: "studio", tags: ["Recording", "Mix"], price: { de: "ab 45 € / Std", en: "from €45 / h" }, match: true, likes: 140 },
  { id: "release", kind: "creative", title: "Kollektiv Rauschen", sub: { de: "Kreativteam · Cover, Video, Promo", en: "Creative team · cover, video, promo" }, text: { de: "Drei Leute, ein Ziel: dein nächster Release sieht so gut aus, wie er klingt.", en: "Three people, one goal: your next release looks as good as it sounds." }, image: "business", tags: ["Cover", "Video"], likes: 61 },
  { id: "kofi", kind: "artist", title: "Kofi Brandt", sub: { de: "DJ & Producer · Berlin", en: "DJ & producer · Berlin" }, text: { de: "House am Sonntagmorgen. Offen für Kollabos.", en: "House on Sunday mornings. Open to collabs." }, image: "artists", tags: ["House", "DJ"], fresh: true, likes: 302 },
  { id: "glasfabrik", kind: "music", title: "Glasfabrik", sub: { de: "Track · Ida Morgen · 2:48", en: "Track · Ida Morgen · 2:48" }, text: { de: "Synths, Regen, eine kaputte Drum-Machine.", en: "Synths, rain, a broken drum machine." }, image: "music", tags: ["Electronica"], audio: "/audio/preview-2.mp3", fresh: true, likes: 57 },
  { id: "ateliers", kind: "event", title: "Offene Ateliers", sub: { de: "Ausstellung · Berlin · So 14:00", en: "Exhibition · Berlin · Sun 2 pm" }, text: { de: "Zwölf Ateliers, ein Hof, Musik ab 18 Uhr.", en: "Twelve studios, one courtyard, music from 6 pm." }, image: "press", tags: ["Kunst", "Foto"], badge: { de: "noch 12 Tage", en: "12 days left" }, fresh: true, likes: 97 },
  { id: "lina", kind: "artist", title: "Lina Okafor", sub: { de: "Fotografin · München", en: "Photographer · Munich" }, text: { de: "Konzertfotos, Cover, Porträts. Lieber analog.", en: "Gig photos, covers, portraits. Prefers film." }, image: "press", tags: ["Foto", "Cover"], match: true, likes: 176 },
  { id: "kreise", kind: "music", title: "Kreise", sub: { de: "Track · Mila Sternberg · 3:40", en: "Track · Mila Sternberg · 3:40" }, text: { de: "Akustik-Version, live im Treppenhaus.", en: "Acoustic version, recorded live in a stairwell." }, image: "feed-2", tags: ["Akustik"], audio: "/audio/preview-3.mp3", likes: 130 },
];

export type EventItem = { id: string; title: string; type: L; date: L; place: string; image: PhotoName; countdown: L; tickets?: L; days: number };

export const EVENTS: EventItem[] = [
  { id: "beat", title: "Beat-Workshop", type: { de: "Workshop", en: "Workshop" }, date: { de: "Mi, 20:00", en: "Wed, 8 pm" }, place: "Studio Nord, Hamburg", image: "organizers", countdown: { de: "noch 3 Tage", en: "3 days left" }, days: 3 },
  { id: "warehouse", title: "Warehouse Night", type: { de: "Club", en: "Club" }, date: { de: "Sa, 23:00", en: "Sat, 11 pm" }, place: "Halle 7, Leipzig", image: "card-event", countdown: { de: "noch 6 Tage", en: "6 days left" }, tickets: { de: "wenige Tickets", en: "few tickets" }, days: 6 },
  { id: "ateliers", title: "Offene Ateliers", type: { de: "Ausstellung", en: "Exhibition" }, date: { de: "So, 14:00", en: "Sun, 2 pm" }, place: "Hinterhof 12, Berlin", image: "press", countdown: { de: "noch 12 Tage", en: "12 days left" }, days: 12 },
  { id: "hafen", title: "Hafen Open Air", type: { de: "Konzert", en: "Concert" }, date: { de: "Fr, 18:00", en: "Fri, 6 pm" }, place: "Kaimauer, Hamburg", image: "crowd", countdown: { de: "noch 20 Tage", en: "20 days left" }, days: 20 },
];

export type Chat = { id: string; name: string; image: PhotoName; preview: L; request?: boolean; messages: { me: boolean; text: L }[]; reply: L };

export const CHATS: Chat[] = [
  {
    id: "mila", name: "Mila Sternberg", image: "for-artists", preview: { de: "Hast du am Freitag Zeit?", en: "Free on Friday?" },
    messages: [
      { me: false, text: { de: "Hey! Dein Track „Nachtfahrt“ läuft hier gerade rauf und runter.", en: "Hey! Your track “Nachtfahrt” is on repeat here." } },
      { me: false, text: { de: "Hast du am Freitag Zeit für eine Session?", en: "Free on Friday for a session?" } },
    ],
    reply: { de: "Perfekt, ich bring Kaffee mit. Studio Nord, 18 Uhr? ☕", en: "Perfect, I’ll bring coffee. Studio Nord, 6 pm? ☕" },
  },
  {
    id: "nord", name: "Studio Nord", image: "studio", preview: { de: "Euer Termin ist reserviert.", en: "Your slot is reserved." },
    messages: [{ me: false, text: { de: "Euer Termin am Freitag ist reserviert. Bis dann!", en: "Your Friday slot is reserved. See you!" } }],
    reply: { de: "Alles klar, wir halten den Raum frei.", en: "Got it, we’ll keep the room free." },
  },
  {
    id: "lina", name: "Lina Okafor", image: "press", request: true, preview: { de: "Anfrage: Cover-Shooting", en: "Request: cover shoot" },
    messages: [{ me: false, text: { de: "Hi, ich würde gern das Cover für deinen nächsten Release fotografieren.", en: "Hi, I’d love to shoot the cover for your next release." } }],
    reply: { de: "Cool, schick mir gern ein paar Referenzen!", en: "Nice, send me a few references!" },
  },
];

// Match-Stapel unter Start: nur Leute für Zusammenarbeit (Artists, Studios, Kreative), keine Events und Tracks
export const MATCH_IDS = ["mila", "nord", "kofi", "release", "lina"];

export type Notice = { text: L; target: "events" | "messages" | "profile"; chat?: string };

// Push-Banner; Ziel „events“ öffnet Entdecken mit dem Chip Events
export const NOTICES: Notice[] = [
  { text: { de: "Lina hat deinem Track eine Bubble gegeben", en: "Lina gave your track a bubble" }, target: "profile" },
  { text: { de: "Neues Match mit Studio Nord", en: "New match with Studio Nord" }, target: "messages", chat: "nord" },
  { text: { de: "Noch 1 Tag bis Warehouse Night. Nur noch wenige Tickets!", en: "1 day until Warehouse Night. Only a few tickets left!" }, target: "events" },
];

// Entdecken > Chancen: erfundene Ausschreibungen
export type Opportunity = { id: string; title: L; by: L; deadline: L; fee?: L; image: PhotoName; soon?: boolean };

export const OPPORTUNITIES: Opportunity[] = [
  { id: "wandbild", title: { de: "Open Call: Wandbild Hafenhalle", en: "Open call: mural at Hafenhalle" }, by: { de: "Kulturzentrum · Hamburg", en: "Culture centre · Hamburg" }, deadline: { de: "Frist in 9 Tagen", en: "Due in 9 days" }, fee: { de: "2.500 €", en: "€2,500" }, image: "press" },
  { id: "support", title: { de: "Support-Slot gesucht", en: "Support slot open" }, by: { de: "Club Kessel · Leipzig", en: "Club Kessel · Leipzig" }, deadline: { de: "Frist morgen", en: "Due tomorrow" }, fee: { de: "Gage + Gästeliste", en: "Fee + guest list" }, image: "crowd", soon: true },
  { id: "tourfoto", title: { de: "Fotograf:in für Tour", en: "Photographer for a tour" }, by: { de: "Band Nachtschicht · 6 Städte", en: "Band Nachtschicht · 6 cities" }, deadline: { de: "Frist in 2 Wochen", en: "Due in 2 weeks" }, fee: { de: "Tagessatz", en: "Day rate" }, image: "organizers" },
];

// Entdecken > Förderung: erfundene Programme, keine echten Förderer
export type Funding = { id: string; title: L; by: L; amount: L; deadline: L };

export const FUNDING: Funding[] = [
  { id: "projekt", title: { de: "Projektförderung Musik", en: "Music project grant" }, by: { de: "Fonds Klangraum", en: "Fonds Klangraum" }, amount: { de: "bis 10.000 €", en: "up to €10,000" }, deadline: { de: "Frist in 3 Wochen", en: "Due in 3 weeks" } },
  { id: "stipendium", title: { de: "Stipendium Bildende Kunst", en: "Visual arts fellowship" }, by: { de: "Stiftung Hafenlicht", en: "Stiftung Hafenlicht" }, amount: { de: "1.200 € im Monat", en: "€1,200 a month" }, deadline: { de: "Frist in 5 Wochen", en: "Due in 5 weeks" } },
  { id: "tour", title: { de: "Tourförderung Newcomer", en: "Newcomer tour support" }, by: { de: "Netzwerk Livemusik", en: "Netzwerk Livemusik" }, amount: { de: "bis 4.000 €", en: "up to €4,000" }, deadline: { de: "laufend", en: "rolling" } },
];

// Entdecken > Profile
export const PROFILE_IDS = ["mila", "nord", "kofi", "lina"];

export const PROFILE = {
  name: "Juno Vale",
  handle: "@junovale",
  image: "card-music" as PhotoName,
  bio: { de: "Producerin aus Hamburg. Lo-Fi, Nachtfahrten, Field Recordings. Erste EP im Frühjahr.", en: "Producer from Hamburg. Lo-fi, night drives, field recordings. First EP this spring." },
  stats: [
    { value: "48", label: { de: "Posts", en: "Posts" } },
    { value: "2.310", label: { de: "Follower", en: "Followers" } },
    { value: "5.870", label: { de: "Bubbles", en: "Bubbles" } },
  ],
  highlights: [{ de: "Studio", en: "Studio" }, { de: "Live", en: "Live" }, { de: "Releases", en: "Releases" }, { de: "Touren", en: "Tours" }],
  grid: ["card-music", "music", "studio", "feed-2", "crowd", "card-event", "organizers", "for-artists", "reminders"] as PhotoName[],
  tracks: ["nachtfahrt", "glasfabrik", "kreise"],
};

// Bedientexte der Vorschau
export const UI = {
  de: {
    region: "Interaktive App-Vorschau",
    nav: "App-Navigation",
    hint: "Wisch nach rechts zum Zusammenarbeiten",
    tabs: { home: "Start", discover: "Entdecken", create: "Erstellen", messages: "Nachrichten", profile: "Profil", events: "Events" }, // events, modes: nur noch für die Showcase-Screens (screen-views.tsx)
    modes: { swipe: "Swipe", scroll: "Scroll" },
    home: { label: "Ansicht", feed: "Feed", match: "Match" },
    kinds: { artist: "Artist", music: "Track", event: "Event", studio: "Studio", creative: "Kreativ" },
    chips: { label: "Kategorien", all: "Alle", music: "Musik", events: "Events", chances: "Chancen", funding: "Förderung", profiles: "Profile" },
    algo: { label: "Algorithmus", forYou: "Für dich", fresh: "Neu entdecken", forYouHint: "Für dich: sortiert nach dem, was du magst.", freshHint: "Neu entdecken: Algorithmus aus. Newcomer und Unbekanntes zuerst." },
    actions: { nope: "Nicht jetzt", undo: "Rückgängig", collab: "Zusammenarbeiten", save: "Merken", play: "Hörprobe abspielen", pause: "Hörprobe stoppen", bubble: "Bubble geben", comment: "Kommentare" },
    collabStamp: "ZUSAMMENARBEITEN",
    nopeStamp: "NICHT JETZT",
    empty: "Alles gesehen. Schau später wieder rein oder fang von vorn an.",
    restart: "Von vorn",
    saved: "Gemerkt",
    match: { title: "Ihr habt ein Match", text: "Du und {name} wollt zusammenarbeiten.", write: "Nachricht schreiben", later: "Weiter swipen" },
    events: { yours: "Deine Events", all: "Events in deiner Nähe", save: "Merken", saved: "Gemerkt", tickets: "Tickets", reminder: "Wir erinnern dich 7 Tage, 1 Tag und 3 Stunden vorher." },
    ticket: { title: "Tickets", text: "In der App holst du hier Tickets oder trägst dich auf die Gästeliste ein. Kaufen ist in der Beta noch aus, in dieser Vorschau gibt es keinen echten Ticketkauf.", back: "Zurück" },
    chances: { title: "Ausschreibungen für dich", saved: "Gemerkt. Wir erinnern dich vor der Frist." },
    funding: { title: "Förderprogramme", more: "Über 300 Programme in der App, gefiltert nach Sparte und Stadt." },
    profiles: { title: "Leute aus deiner Szene" },
    messages: { title: "Nachrichten", requests: "Anfrage", placeholder: "Nachricht schreiben …", send: "Senden", back: "Zurück", typing: "schreibt …" },
    profile: { edit: "Bearbeiten", editHint: "In der App kannst du dein Profil hier gestalten.", posts: "Posts", tracks: "Tracks", events: "Events" },
    create: { title: "Erstellen", items: { post: "Beitrag", reel: "Reel", story: "Story", sound: "Sound", beat: "Beat", event: "Event", call: "Ausschreibung" }, previewText: "Hier wählst du in der App Fotos, Videos oder Audio aus und veröffentlichst sie.", close: "Schließen" },
    status: "9:41",
    now: "jetzt",
    reset: "Vorschau zurücksetzen",
    verified: "Geprüft",
    backstage: { label: "Backstage", title: "Nur auf Einladung.", text: "Backstage ist der private Bereich für etablierte Artists, Studios und Venues. Bewirb dich auf der Website.", close: "Verstanden" },
  },
  en: {
    region: "Interactive app preview",
    nav: "App navigation",
    hint: "Swipe right to collab",
    tabs: { home: "Home", discover: "Discover", create: "Create", messages: "Messages", profile: "Profile", events: "Events" },
    modes: { swipe: "Swipe", scroll: "Scroll" },
    home: { label: "View", feed: "Feed", match: "Match" },
    kinds: { artist: "Artist", music: "Track", event: "Event", studio: "Studio", creative: "Creative" },
    chips: { label: "Categories", all: "All", music: "Music", events: "Events", chances: "Opportunities", funding: "Funding", profiles: "Profiles" },
    algo: { label: "Algorithm", forYou: "For you", fresh: "Discover new", forYouHint: "For you: sorted by what you like.", freshHint: "Discover new: algorithm off. Newcomers and unknowns first." },
    actions: { nope: "Not now", undo: "Undo", collab: "Collab", save: "Save", play: "Play preview", pause: "Stop preview", bubble: "Give a bubble", comment: "Comments" },
    collabStamp: "COLLAB",
    nopeStamp: "NOT NOW",
    empty: "You’ve seen everyone. Check back later or start over.",
    restart: "Start over",
    saved: "Saved",
    match: { title: "It’s a match", text: "You and {name} want to work together.", write: "Send a message", later: "Keep swiping" },
    events: { yours: "Your events", all: "Events near you", save: "Save", saved: "Saved", tickets: "Tickets", reminder: "We’ll remind you 7 days, 1 day and 3 hours before." },
    ticket: { title: "Tickets", text: "In the app you get tickets here or put yourself on the guest list. Buying is still off in the beta, and there is no real ticket purchase in this preview.", back: "Back" },
    chances: { title: "Open calls for you", saved: "Saved. We’ll remind you before the deadline." },
    funding: { title: "Funding programmes", more: "Over 300 programmes in the app, filtered by discipline and city." },
    profiles: { title: "People from your scene" },
    messages: { title: "Messages", requests: "Request", placeholder: "Write a message …", send: "Send", back: "Back", typing: "typing …" },
    profile: { edit: "Edit", editHint: "In the app you design your profile here.", posts: "Posts", tracks: "Tracks", events: "Events" },
    create: { title: "Create", items: { post: "Post", reel: "Reel", story: "Story", sound: "Sound", beat: "Beat", event: "Event", call: "Open call" }, previewText: "In the app you pick photos, videos or audio here and publish them.", close: "Close" },
    status: "9:41",
    now: "now",
    reset: "Reset preview",
    verified: "Verified",
    backstage: { label: "Backstage", title: "Invite only.", text: "Backstage is the private space for established artists, studios and venues. Apply on the website.", close: "Got it" },
  },
};
export type UIText = (typeof UI)["de"];
