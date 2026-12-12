"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, CalendarDays, ChevronLeft, Compass, Home, Lock, MapPin, Pause, Play, Plus, RotateCcw, Send, Ticket, User, X } from "lucide-react";
import { APP_NAME } from "@/lib/brand";
import { asset } from "@/lib/asset";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Photo } from "@/components/site/photo";
import { BrandIcon } from "@/components/site/brand-icons";
import { PhoneFrame } from "@/components/preview/phone-frame";
import {
  CARDS, CHATS, EVENTS, FUNDING, MATCH_IDS, NOTICES, OPPORTUNITIES, PROFILE, PROFILE_IDS, UI,
  type Card, type Notice, type UIText,
} from "@/content/preview-data";

// Interaktive Klick-Vorschau der App im Handy-Rahmen. Alles läuft mit lokalem State im Browser,
// nichts wird gespeichert oder gesendet. Gesten mit Pointer Events, Animationen mit CSS (pv-* in globals.css).
// Aufbau wie die echte App: Start (Feed | Match), Entdecken (Chips), Erstellen, Nachrichten, Profil.
// Farben: Rot (primary) nur für die aktive Hauptaktion, Auswahl und Aktiv-Zustände in Himmelblau (--sky).

type Tab = "home" | "discover" | "messages" | "profile";
type HomeMode = "feed" | "match";
type Chip = "all" | "music" | "events" | "chances" | "funding" | "profiles";
type Algo = "forYou" | "fresh";
type Msg = { me: boolean; text: string };
type Lx = (v: { de: string; en: string }) => string;

const CHIPS: Chip[] = ["all", "music", "events", "chances", "funding", "profiles"];
const START_MODE: HomeMode = "feed"; // wie in der App: Start öffnet mit dem Feed
const THRESHOLD = 90;
const byId = (id: string) => CARDS.find((c) => c.id === id)!;
const MATCH_DECK = MATCH_IDS.map(byId);

// Screen, auf dem die Vorschau startet (Klick auf eine Feature-Tafel, siehe components/showcase/preview-link.tsx)
export type PreviewScreen = "swipe" | "events" | "music" | "matches" | "backstage";

// Fokusfalle für Dialoge: Fokus aufs erste Bedienelement, Tab/Shift+Tab bleiben im Dialog,
// Escape schließt, danach geht der Fokus an das auslösende Element zurück. focusKey: Inhalt gewechselt → neu fokussieren.
const FOCUSABLE = "button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])";
function useFocusTrap<T extends HTMLElement>(open: boolean, onClose: () => void, focusKey?: unknown) {
  const ref = useRef<T>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const items = () => [...(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    const onKey = (e: KeyboardEvent) => {
      const box = ref.current;
      if (!box) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close.current(); return; }
      if (e.key !== "Tab") return;
      const list = items();
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0], last = list[list.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && box.contains(active);
      if (e.shiftKey && (!inside || active === first)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (!inside || active === last)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      if (back?.isConnected && back !== document.body) back.focus({ preventScroll: true });
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });
  }, [open, focusKey]);
  return ref;
}

export function AppPreview({ lang, open }: { lang: Locale; open?: { screen: PreviewScreen; n: number } }) {
  const [run, setRun] = useState(0); // Zurücksetzen = Neustart der Vorschau
  const t = UI[lang];
  return (
    <div className="flex flex-col items-center gap-4">
      <PreviewApp key={`${run}-${open?.n ?? 0}`} lang={lang} t={t} initial={open?.screen} />
      <button type="button" onClick={() => setRun((r) => r + 1)} className="meta inline-flex h-11 items-center gap-2 rounded-full border border-foreground/30 px-5 transition-colors hover:border-foreground" data-testid="preview-reset">
        <RotateCcw className="size-4" aria-hidden />{t.reset}
      </button>
    </div>
  );
}

function PreviewApp({ lang, t, initial }: { lang: Locale; t: UIText; initial?: PreviewScreen }) {
  const L = useCallback<Lx>((v) => v[lang], [lang]);
  const [tab, setTab] = useState<Tab>(initial === "events" || initial === "music" ? "discover" : initial === "matches" ? "messages" : "home");
  const [homeMode, setHomeMode] = useState<HomeMode>(initial === "swipe" ? "match" : START_MODE);
  const [chip, setChip] = useState<Chip>(initial === "music" ? "music" : initial === "events" ? "events" : "all");
  const [algo, setAlgo] = useState<Algo>("forYou");
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<{ id: string; liked: boolean }[]>([]);
  const [swiped, setSwiped] = useState(false); // Hinweis-Pille bis zur ersten Aktion im Match-Stapel
  const [bubbled, setBubbled] = useState<Set<string>>(new Set());
  const [bubbles, setBubbles] = useState<Record<string, number>>({});
  const [pinned, setPinned] = useState<Set<string>>(new Set()); // gemerkte Feed-Posts und Ausschreibungen
  const [savedEvents, setSavedEvents] = useState<string[]>([]);
  const [match, setMatch] = useState<Card | null>(null);
  const [chats, setChats] = useState<Record<string, Msg[]>>(() => Object.fromEntries(CHATS.map((c) => [c.id, c.messages.map((m) => ({ me: m.me, text: m.text[lang] }))])));
  const [openChat, setOpenChat] = useState<string | null>(initial === "matches" ? "mila" : null);
  const [typing, setTyping] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [interacted, setInteracted] = useState(Boolean(initial));
  const [ticket, setTicket] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(initial === "backstage");
  const [createItem, setCreateItem] = useState<string | null>(initial === "backstage" ? "backstage" : null);
  const [profileTab, setProfileTab] = useState<"posts" | "tracks" | "events">("posts");
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  const touch = useCallback(() => setInteracted(true), []);

  // Feed: im Modus „Neu entdecken“ Newcomer zuerst
  const feed = useMemo(() => (algo === "fresh" ? [...CARDS.filter((c) => c.fresh), ...CARDS.filter((c) => !c.fresh).reverse()] : CARDS), [algo]);
  const current = MATCH_DECK[index];

  // Hörproben: immer nur eine gleichzeitig, kein Autoplay
  const toggleAudio = useCallback((card: Card) => {
    if (!card.audio) return;
    touch();
    if (playing === card.id) {
      audio.current?.pause();
      setPlaying(null);
      return;
    }
    audio.current?.pause();
    const a = new Audio(asset(card.audio));
    a.onended = () => setPlaying(null);
    audio.current = a;
    a.play().then(() => setPlaying(card.id)).catch(() => setPlaying(null));
  }, [playing, touch]);
  useEffect(() => () => audio.current?.pause(), []);

  const decide = useCallback((dir: "left" | "right" | "save") => {
    if (!current) return;
    touch();
    setSwiped(true);
    const isLike = dir !== "left";
    setHistory((h) => [...h, { id: current.id, liked: isLike }]);
    setIndex((i) => i + 1);
    if (dir === "save") showToast(`${t.saved}: ${current.title}`);
    if (dir === "right" && current.match) setTimeout(() => setMatch(current), 280);
  }, [current, touch, showToast, t.saved]);

  const undo = useCallback(() => {
    if (!history.length) return;
    setHistory((h) => h.slice(0, -1));
    setIndex((i) => Math.max(0, i - 1));
  }, [history]);

  // Simulierte Push-Nachrichten: erst nach der ersten Aktion, nach 4, 24 und 44 s, je 5,5 s sichtbar
  useEffect(() => {
    if (!interacted) return;
    const timers = NOTICES.map((n, i) => setTimeout(() => {
      setNotice(n);
      setTimeout(() => setNotice((cur) => (cur === n ? null : cur)), 5500);
    }, 4000 + i * 20000));
    return () => timers.forEach(clearTimeout);
  }, [interacted]);

  const openNotice = (n: Notice) => {
    setNotice(null);
    if (n.target === "events") { setTab("discover"); setChip("events"); }
    else setTab(n.target);
    setOpenChat(n.chat ?? null);
  };

  const sendMessage = (chatId: string, text: string) => {
    const reply = CHATS.find((c) => c.id === chatId)?.reply[lang];
    touch();
    setChats((c) => ({ ...c, [chatId]: [...(c[chatId] ?? []), { me: true, text }] }));
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      if (reply) setChats((c) => ({ ...c, [chatId]: [...(c[chatId] ?? []), { me: false, text: reply }] }));
    }, 1400);
  };

  const toggleEvent = (id: string) => {
    touch();
    setSavedEvents((s) => {
      if (s.includes(id)) return s.filter((x) => x !== id);
      showToast(t.events.reminder);
      return [id, ...s];
    });
  };

  const togglePin = (id: string, message?: string) => {
    touch();
    const on = pinned.has(id);
    setPinned((s) => { const n = new Set(s); if (on) n.delete(id); else n.add(id); return n; });
    if (!on && message) showToast(message);
  };

  const dialogOpen = Boolean(match || ticket || createOpen);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (dialogOpen || tab !== "home" || homeMode !== "match" || (e.target as HTMLElement).closest("input, textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); decide("right"); }
    if (e.key === "ArrowLeft") { e.preventDefault(); decide("left"); }
    if (e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
  };

  const bubbleCount = (c: Card) => (bubbles[c.id] ?? c.likes);
  const giveBubble = (c: Card, force = false) => {
    touch();
    const on = bubbled.has(c.id);
    if (on && force) return; // Doppeltipp gibt nur eine Bubble, nimmt sie nie zurück
    setBubbled((s) => { const n = new Set(s); if (on) n.delete(c.id); else n.add(c.id); return n; });
    setBubbles((l) => ({ ...l, [c.id]: bubbleCount(c) + (on ? -1 : 1) }));
  };

  const closeCreate = () => { setCreateOpen(false); setCreateItem(null); };
  const matchRef = useFocusTrap<HTMLDivElement>(Boolean(match), () => setMatch(null));
  const ticketRef = useFocusTrap<HTMLDivElement>(Boolean(ticket), () => setTicket(null));
  const createRef = useFocusTrap<HTMLDivElement>(createOpen, closeCreate, createItem);

  return (
    <PhoneFrame label={t.region} time={t.status}>
      <div className="flex h-full flex-col" onKeyDown={onKeyDown} tabIndex={-1} data-testid="preview">
        {/* Push-Banner */}
        {notice && (
          <button type="button" onClick={() => openNotice(notice)} className="pv-drop absolute inset-x-2 top-1 z-50 flex items-center gap-3 rounded-3xl bg-white/95 p-3 text-left text-[#03203d] shadow-xl" data-testid="preview-notice">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><BrandIcon name="bell" className="size-5" /></span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="flex justify-between text-[0.65rem] font-semibold uppercase opacity-70"><span>{APP_NAME}</span><span>{t.now}</span></span>
              <span className="line-clamp-2 block leading-snug font-medium">{L(notice.text)}</span>
            </span>
          </button>
        )}
        <p className="sr-only" aria-live="polite">{notice ? L(notice.text) : ""}</p>

        <div className="relative min-h-0 flex-1">
          {tab === "home" && (
            <div className="flex h-full flex-col">
              <div className="flex shrink-0 items-center justify-between gap-2 px-3 pb-2">
                <Brand />
                <Segmented
                  label={t.home.label} value={homeMode} testId="preview-home-mode"
                  options={[["feed", t.home.feed], ["match", t.home.match]]}
                  onChange={(m) => { touch(); setHomeMode(m); }}
                />
              </div>
              {homeMode === "feed" ? (
                <Feed
                  t={t} L={L} feed={feed} algo={algo}
                  setAlgo={(a) => { touch(); setAlgo(a); showToast(a === "fresh" ? t.algo.freshHint : t.algo.forYouHint); }}
                  bubbled={bubbled} bubbleCount={bubbleCount} giveBubble={giveBubble}
                  pinned={pinned} togglePin={(id) => togglePin(id)} playing={playing} toggleAudio={toggleAudio}
                />
              ) : (
                <MatchStack
                  t={t} L={L} current={current} next={MATCH_DECK[index + 1]} decide={decide} undo={undo} canUndo={history.length > 0}
                  showHint={!swiped} playing={playing} toggleAudio={toggleAudio}
                  restart={() => { setIndex(0); setHistory([]); }}
                />
              )}
            </div>
          )}
          {tab === "discover" && (
            <Discover
              t={t} L={L} chip={chip} setChip={(c) => { touch(); setChip(c); }}
              playing={playing} toggleAudio={toggleAudio}
              savedEvents={savedEvents} toggleEvent={toggleEvent} openTicket={(id) => { touch(); setTicket(id); }}
              pinned={pinned} togglePin={(id) => togglePin(id, t.chances.saved)}
            />
          )}
          {tab === "messages" && (
            <Messages t={t} chats={chats} openChat={openChat} setOpenChat={(id) => { touch(); setOpenChat(id); }} typing={typing} send={sendMessage} lang={lang} />
          )}
          {tab === "profile" && <Profile t={t} L={L} tab={profileTab} setTab={setProfileTab} onEdit={() => { touch(); showToast(t.profile.editHint); }} playing={playing} toggleAudio={toggleAudio} />}

          {/* Match-Dialog */}
          {match && (
            <div ref={matchRef} role="dialog" aria-modal="true" aria-label={t.match.title} className="pv-fade absolute inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-[var(--ink)]/95 p-6 text-center text-[var(--bone)]" data-testid="preview-match">
              <div className="flex -space-x-5">
                <span className="relative size-24 overflow-hidden rounded-full ring-4 ring-primary"><Photo name={PROFILE.image} sizes="96px" /></span>
                <span className="relative size-24 overflow-hidden rounded-full ring-4 ring-[var(--sky,#55C2F7)]"><Photo name={match.image} sizes="96px" /></span>
              </div>
              <p className="poster text-4xl">{t.match.title}</p>
              <p className="text-sm text-white/80">{t.match.text.replace("{name}", match.title)}</p>
              <button type="button" onClick={() => { setMatch(null); setTab("messages"); setOpenChat(CHATS.some((c) => c.id === match.id) ? match.id : "mila"); }} className="meta flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground">
                <BrandIcon name="messages" className="size-4" />{t.match.write}
              </button>
              <button type="button" onClick={() => setMatch(null)} className="meta h-12 w-full rounded-full border border-white/40">{t.match.later}</button>
            </div>
          )}

          {/* Ticket-Hinweis */}
          {ticket && (
            <div ref={ticketRef} role="dialog" aria-modal="true" aria-label={t.ticket.title} className="pv-fade absolute inset-0 z-40 flex flex-col justify-center gap-4 bg-background p-6" data-testid="preview-ticket">
              <span className="grid size-16 place-items-center rounded-full bg-[var(--sky,#55C2F7)] text-[var(--ink)]"><Ticket className="size-7" aria-hidden /></span>
              <p className="poster text-4xl">{t.ticket.title}</p>
              <p className="text-sm font-semibold">{EVENTS.find((e) => e.id === ticket)?.title}</p>
              <p className="text-sm text-muted-foreground">{t.ticket.text}</p>
              <button type="button" onClick={() => setTicket(null)} className="meta h-12 rounded-full border border-foreground/30">{t.ticket.back}</button>
            </div>
          )}

          {/* Erstellen */}
          {createOpen && (
            <div className="absolute inset-0 z-40 flex flex-col justify-end bg-black/50" onClick={closeCreate}>
              <div ref={createRef} role="dialog" aria-modal="true" aria-label={t.create.title} className="pv-sheet rounded-t-[2rem] bg-card p-5" onClick={(e) => e.stopPropagation()} data-testid="preview-create">
                {createItem === "backstage" ? (
                  <div className="space-y-4 text-center" data-testid="preview-backstage">
                    <span className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--ink)] text-[var(--sky,#55C2F7)]"><Lock className="size-6" aria-hidden /></span>
                    <p className="poster text-3xl">{t.backstage.title}</p>
                    <p className="text-sm text-muted-foreground">{t.backstage.text}</p>
                    <button type="button" onClick={closeCreate} className="meta h-12 w-full rounded-full bg-primary text-primary-foreground">{t.backstage.close}</button>
                  </div>
                ) : createItem ? (
                  <div className="space-y-4">
                    <p className="poster text-3xl">{createItem}</p>
                    <div className="grid aspect-[4/3] place-items-center rounded-3xl border border-dashed text-muted-foreground"><Plus className="size-8" aria-hidden /></div>
                    <p className="text-sm text-muted-foreground">{t.create.previewText}</p>
                    <button type="button" onClick={closeCreate} className="meta h-12 w-full rounded-full bg-primary text-primary-foreground">{t.create.close}</button>
                  </div>
                ) : (
                  <>
                    <p className="mb-3 font-semibold">{t.create.title}</p>
                    <ul className="grid grid-cols-4 gap-2">
                      {Object.values(t.create.items).map((label) => (
                        <li key={label}>
                          <button type="button" onClick={() => setCreateItem(label)} className="flex w-full flex-col items-center gap-1.5 rounded-2xl border p-2 text-[0.65rem] transition-colors hover:border-[var(--sky,#55C2F7)]">
                            <span className="grid size-9 place-items-center rounded-full bg-[var(--sky,#55C2F7)]/25 text-foreground"><Plus className="size-4" aria-hidden /></span>
                            <span className="max-w-full truncate">{label}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={() => setCreateItem("backstage")} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-[var(--ink)] p-3 text-left text-sm text-[var(--bone)]" data-testid="preview-backstage-entry">
                      <Lock className="size-4 text-[var(--sky,#55C2F7)]" aria-hidden />
                      <span className="flex-1 font-semibold">{t.backstage.label}</span>
                      <span className="meta text-[var(--sky,#55C2F7)]">{t.backstage.title}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Toast */}
          <div aria-live="polite" className="pointer-events-none absolute inset-x-3 bottom-2 z-30 flex justify-center">
            {toast && <p className="pv-fade rounded-2xl bg-foreground px-4 py-2 text-center text-xs text-background shadow-lg" data-testid="preview-toast">{toast}</p>}
          </div>
        </div>

        {/* Tab-Leiste: Start, Entdecken, Erstellen (+), Nachrichten, Profil */}
        <nav aria-label={t.nav} className="z-30 grid shrink-0 grid-cols-5 items-center border-t bg-background/95 px-2 pt-1.5 pb-5" data-testid="preview-tabbar">
          {([
            ["home", t.tabs.home],
            ["discover", t.tabs.discover],
            ["create", t.tabs.create],
            ["messages", t.tabs.messages],
            ["profile", t.tabs.profile],
          ] as const).map(([key, label]) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                aria-label={label}
                aria-current={active ? "page" : undefined}
                onClick={() => { touch(); if (key === "create") setCreateOpen(true); else { setTab(key); setOpenChat(null); } }}
                className={cn("flex flex-col items-center gap-0.5 py-0.5 text-[0.6rem]", active ? "font-semibold text-foreground" : "text-muted-foreground")}
              >
                {key === "create" ? (
                  <span className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-md"><Plus className="size-5" aria-hidden /></span>
                ) : (
                  <>
                    <span className={cn("grid h-7 w-11 place-items-center rounded-full transition-colors", active && "bg-[var(--sky,#55C2F7)] text-[var(--ink)]")}>
                      {key === "home" ? <Home className="size-5" aria-hidden /> : key === "discover" ? <Compass className="size-5" aria-hidden /> : key === "messages" ? <BrandIcon name="messages" /> : <User className="size-5" aria-hidden />}
                    </span>
                    {label}
                  </>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </PhoneFrame>
  );
}

// ---------------------------------------------------------------- Bausteine

function Brand() {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- statischer Export, kleines Markenzeichen */}
      <img src={asset("/brand/b-mark-64.png")} alt="" className="h-5 w-auto shrink-0" />
      <span className="truncate text-sm font-semibold tracking-tight">{APP_NAME}</span>
    </span>
  );
}

// Umschalter mit zwei Optionen (Feed | Match, Für dich | Neu entdecken), Auswahl in Himmelblau
function Segmented<V extends string>({ label, value, options, onChange, testId, wide }: { label: string; value: V; options: [V, string][]; onChange: (v: V) => void; testId?: string; wide?: boolean }) {
  return (
    <div role="group" aria-label={label} className={cn("flex rounded-full bg-muted p-0.5 text-[0.7rem]", wide && "grid grid-cols-2")} data-testid={testId}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn("rounded-full px-3 py-1 whitespace-nowrap transition-colors", value === v ? "bg-[var(--sky,#55C2F7)] font-semibold text-[var(--ink)] shadow-sm" : "text-muted-foreground")}>{text}</button>
      ))}
    </div>
  );
}

function Badge({ children, tone = "primary", className }: { children: React.ReactNode; tone?: "primary" | "sky" | "bone"; className?: string }) {
  return (
    <span className={cn("meta rounded-full px-2.5 py-1 whitespace-nowrap", tone === "primary" ? "bg-primary text-primary-foreground" : tone === "sky" ? "bg-[var(--sky,#55C2F7)] text-[var(--ink)]" : "bg-[var(--bone)] text-[var(--ink)]", className)}>{children}</span>
  );
}

function AudioButton({ playing, onClick, t }: { playing: boolean; onClick: () => void; t: UIText }) {
  return (
    <button type="button" onClick={onClick} aria-label={playing ? t.actions.pause : t.actions.play} aria-pressed={playing} className="flex w-full items-center gap-3 rounded-full bg-black/45 p-1.5 pr-4 text-white backdrop-blur" data-testid="preview-play">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">{playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}</span>
      <span aria-hidden className={cn("flex h-6 flex-1 items-center gap-[3px]", playing && "pv-wave")}>
        {Array.from({ length: 22 }, (_, i) => <span key={i} className="w-[3px] rounded-full bg-white/70" style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${(i % 7) * 0.08}s` }} />)}
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- Start > Feed

type FeedProps = {
  t: UIText; L: Lx; feed: Card[]; algo: Algo; setAlgo: (a: Algo) => void;
  bubbled: Set<string>; bubbleCount: (c: Card) => number; giveBubble: (c: Card, force?: boolean) => void;
  pinned: Set<string>; togglePin: (id: string) => void; playing: string | null; toggleAudio: (c: Card) => void;
};

function Feed(p: FeedProps) {
  const { L, t } = p;
  const [burst, setBurst] = useState<string | null>(null);
  const lastTap = useRef<{ id: string; at: number } | null>(null);
  // Doppeltipp-Erkennung über den Zeitstempel des Klick-Events
  const tap = (c: Card, now: number) => {
    if (lastTap.current?.id === c.id && now - lastTap.current.at < 320) {
      p.giveBubble(c, true);
      setBurst(c.id);
      setTimeout(() => setBurst(null), 700);
      lastTap.current = null;
    } else lastTap.current = { id: c.id, at: now };
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-3 pb-2">
        <Segmented label={t.algo.label} value={p.algo} wide options={[["forYou", t.algo.forYou], ["fresh", t.algo.fresh]]} onChange={p.setAlgo} />
      </div>
      <ul className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-width:none]" data-testid="preview-feed">
        {p.feed.map((c, i) => {
          const reel = c.kind === "music" || i % 4 === 2;
          const on = p.bubbled.has(c.id);
          const pin = p.pinned.has(`post-${c.id}`);
          return (
            <li key={c.id} className="overflow-hidden rounded-3xl border bg-card">
              <div className="flex items-center gap-2 px-3 py-2">
                <span className="relative size-7 overflow-hidden rounded-full"><Photo name={c.image} sizes="28px" /></span>
                <span className="min-w-0 flex-1 truncate text-xs font-semibold">{c.title}</span>
                <span className="meta rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{reel ? "Reel" : t.kinds[c.kind]}</span>
              </div>
              <button type="button" className={cn("relative block w-full overflow-hidden rounded-2xl", reel ? "aspect-[4/5]" : "aspect-square")} onClick={(e) => tap(c, e.timeStamp)} aria-label={`${c.title}: ${t.actions.bubble}`} data-testid="feed-image">
                <Photo name={c.image} sizes="340px" imgProps={{ draggable: false }} />
                <span className="absolute top-2 left-2 flex gap-1.5">
                  {c.badge && <Badge>{L(c.badge)}</Badge>}
                  {c.fresh && <Badge tone="sky">Newcomer</Badge>}
                </span>
                {burst === c.id && <BrandIcon name="bubble" filled className="pv-burst absolute top-1/2 left-1/2 size-24 text-primary drop-shadow-lg" />}
              </button>
              <div className="space-y-2 p-3">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => p.giveBubble(c)} aria-pressed={on} aria-label={t.actions.bubble} className="flex items-center gap-1 text-xs" data-testid="feed-like">
                    <BrandIcon name="bubble" filled={on} className={cn("size-6", on && "text-primary")} />
                    <span data-testid="feed-like-count">{p.bubbleCount(c)}</span>
                  </button>
                  <span className="flex items-center text-muted-foreground" title={t.actions.comment}><BrandIcon name="comment" className="size-6" /></span>
                  <button type="button" onClick={() => p.togglePin(`post-${c.id}`)} aria-pressed={pin} aria-label={t.actions.save} className="ml-auto" data-testid="feed-pin">
                    <BrandIcon name="pin" filled={pin} className={cn("size-6", pin && "text-[var(--sky,#55C2F7)]")} />
                  </button>
                </div>
                <p className="text-xs"><span className="font-semibold">{c.title}</span> {L(c.text)}</p>
                {c.audio && <div className="rounded-full bg-[var(--ink)]"><AudioButton playing={p.playing === c.id} onClick={() => p.toggleAudio(c)} t={t} /></div>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- Start > Match

type MatchProps = {
  t: UIText; L: Lx; current?: Card; next?: Card; decide: (d: "left" | "right" | "save") => void; undo: () => void; canUndo: boolean;
  showHint: boolean; playing: string | null; toggleAudio: (c: Card) => void; restart: () => void;
};

function MatchStack(p: MatchProps) {
  const { t, L, current, next } = p;
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  const fly = (dir: "left" | "right" | "save") => {
    if (!current || leaving) return;
    setLeaving(dir === "left" ? "left" : "right");
    setTimeout(() => {
      p.decide(dir);
      setLeaving(null);
      setDrag({ x: 0, y: 0, active: false });
    }, 220);
  };

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    start.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ x: 0, y: 0, active: true });
  };
  const move = (e: React.PointerEvent) => {
    if (!start.current) return;
    setDrag({ x: e.clientX - start.current.x, y: (e.clientY - start.current.y) * 0.25, active: true });
  };
  const up = () => {
    if (!start.current) return;
    start.current = null;
    if (drag.x > THRESHOLD) fly("right");
    else if (drag.x < -THRESHOLD) fly("left");
    else setDrag({ x: 0, y: 0, active: false });
  };

  const x = leaving === "right" ? 520 : leaving === "left" ? -520 : drag.x;
  const collabOpacity = Math.max(0, Math.min(1, x / THRESHOLD));
  const nopeOpacity = Math.max(0, Math.min(1, -x / THRESHOLD));

  return (
    <div className="flex min-h-0 flex-1 flex-col px-3" data-testid="preview-match-stack">
      <div className="relative min-h-0 flex-1 touch-pan-y select-none" data-testid="swipe-stack">
        {next && (
          <div aria-hidden className="absolute inset-0 scale-[0.95] opacity-70"><CardView card={next} L={L} /></div>
        )}
        {current ? (
          <div
            key={current.id}
            className={cn("pv-card absolute inset-0 cursor-grab active:cursor-grabbing", drag.active && !leaving && "pv-dragging")}
            style={{ transform: `translate(${x}px, ${drag.y}px) rotate(${x / 16}deg)` }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            data-testid="swipe-card"
            data-card={current.id}
          >
            <CardView card={current} L={L} playing={p.playing === current.id} onPlay={() => p.toggleAudio(current)} t={t} />
            <span aria-hidden className="meta pointer-events-none absolute top-14 left-4 -rotate-12 rounded-2xl border-4 border-[var(--sky,#55C2F7)] px-3 py-1 text-lg text-[var(--sky,#55C2F7)]" style={{ opacity: collabOpacity }}>{t.collabStamp}</span>
            <span aria-hidden className="meta pointer-events-none absolute top-14 right-4 rotate-12 rounded-2xl border-4 border-white px-3 py-1 text-lg text-white" style={{ opacity: nopeOpacity }}>{t.nopeStamp}</span>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 rounded-3xl border border-dashed p-6 text-center text-sm text-muted-foreground" data-testid="preview-match-empty">
            <BrandIcon name="collab" className="size-10 text-[var(--sky,#55C2F7)]" />
            <p>{t.empty}</p>
            <button type="button" onClick={p.restart} className="meta h-11 rounded-full bg-[var(--sky,#55C2F7)] px-5 text-[var(--ink)]">{t.restart}</button>
          </div>
        )}
        {p.showHint && current && (
          <p className="pv-pulse pointer-events-none absolute inset-x-6 top-[38%] z-20 rounded-full bg-[var(--bone)] px-3 py-2 text-center text-xs font-semibold text-[var(--ink)] shadow-lg" data-testid="preview-hint">→ {t.hint}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-center gap-3 py-3">
        <RoundButton label={t.actions.nope} onClick={() => fly("left")} disabled={!current}><X className="size-5" /></RoundButton>
        <RoundButton label={t.actions.undo} onClick={p.undo} disabled={!p.canUndo} small><RotateCcw className="size-4" /></RoundButton>
        <RoundButton label={t.actions.collab} onClick={() => fly("right")} disabled={!current} primary><BrandIcon name="collab" className="size-6" /></RoundButton>
        <RoundButton label={t.actions.save} onClick={() => fly("save")} disabled={!current} small><BrandIcon name="pin" /></RoundButton>
      </div>
    </div>
  );
}

function RoundButton({ label, onClick, disabled, primary, small, children }: { label: string; onClick: () => void; disabled?: boolean; primary?: boolean; small?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className={cn("grid place-items-center rounded-full border shadow-sm transition-transform active:scale-90 disabled:opacity-40", small ? "size-10" : "size-13", primary ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
      <span aria-hidden className="contents">{children}</span>
    </button>
  );
}

function CardView({ card, L, playing, onPlay, t }: { card: Card; L: Lx; playing?: boolean; onPlay?: () => void; t?: UIText }) {
  return (
    <article className="relative h-full overflow-hidden rounded-3xl bg-[var(--ink)] text-[var(--bone)] shadow-xl">
      <Photo name={card.image} sizes="340px" className="pointer-events-none opacity-85" imgProps={{ draggable: false }} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--ink)] via-[var(--ink)]/20 to-transparent" />
      <div className="absolute top-3 left-3 flex gap-1.5">
        {card.fresh && <Badge tone="sky">Newcomer</Badge>}
      </div>
      <div className="absolute inset-x-0 bottom-0 space-y-2 p-4">
        <p className="meta truncate text-white/75">{L(card.sub)}</p>
        <p className="poster line-clamp-2 text-[clamp(1.9rem,9.5vw,2.3rem)]">{card.title}</p>
        <p className="line-clamp-2 text-sm text-white/85">{L(card.text)}</p>
        <div className="flex items-center gap-2">
          {card.tags.map((tag) => <span key={tag} className="rounded-full border border-white/30 px-2 py-0.5 text-[0.65rem]">{tag}</span>)}
          {card.price && <span className="ml-auto text-xs font-semibold text-[var(--sky,#55C2F7)]">{L(card.price)}</span>}
        </div>
        {card.audio && onPlay && t && <AudioButton playing={!!playing} onClick={onPlay} t={t} />}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------- Entdecken

type DiscoverProps = {
  t: UIText; L: Lx; chip: Chip; setChip: (c: Chip) => void; playing: string | null; toggleAudio: (c: Card) => void;
  savedEvents: string[]; toggleEvent: (id: string) => void; openTicket: (id: string) => void;
  pinned: Set<string>; togglePin: (id: string) => void;
};

function Discover(p: DiscoverProps) {
  const { t } = p;
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 space-y-2 px-3 pb-2">
        <Brand />
        <div role="group" aria-label={t.chips.label} className="-mx-3 flex items-center gap-1.5 overflow-x-auto overscroll-x-contain px-3 pb-0.5 [scrollbar-width:none]" data-testid="preview-chips">
          {CHIPS.map((c) => (
            <button key={c} type="button" aria-pressed={p.chip === c} onClick={() => p.setChip(c)} className={cn("shrink-0 rounded-full border px-3 py-1 text-[0.7rem] whitespace-nowrap transition-colors", p.chip === c ? "border-[var(--sky,#55C2F7)] bg-[var(--sky,#55C2F7)] font-semibold text-[var(--ink)]" : "text-muted-foreground")}>{t.chips[c]}</button>
          ))}
        </div>
      </div>
      <div key={p.chip} className="pv-fade min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-width:none]">
        {p.chip === "all" && <AllGrid {...p} />}
        {p.chip === "music" && <Tracks {...p} />}
        {p.chip === "events" && <Events t={t} L={p.L} saved={p.savedEvents} toggle={p.toggleEvent} openTicket={p.openTicket} />}
        {p.chip === "chances" && <Chances {...p} />}
        {p.chip === "funding" && <Funding {...p} />}
        {p.chip === "profiles" && <Profiles {...p} />}
      </div>
    </div>
  );
}

// Alle: Raster gemischter Kacheln, ein Tipp öffnet den passenden Chip
function AllGrid({ t, L, setChip }: DiscoverProps) {
  const tiles: { id: string; image: Card["image"]; title: string; label: string; chip: Chip }[] = [
    ...CARDS.slice(0, 7).map((c) => ({ id: c.id, image: c.image, title: c.title, label: t.kinds[c.kind], chip: (c.kind === "music" ? "music" : c.kind === "event" ? "events" : "profiles") as Chip })),
    { id: OPPORTUNITIES[0].id, image: OPPORTUNITIES[0].image, title: L(OPPORTUNITIES[0].title), label: t.chips.chances, chip: "chances" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-2" data-testid="preview-all">
      {tiles.map((tile, i) => (
        <li key={tile.id}>
          <button type="button" onClick={() => setChip(tile.chip)} className={cn("relative block w-full overflow-hidden rounded-2xl bg-[var(--ink)] text-left text-[var(--bone)]", i % 3 === 0 ? "aspect-[3/4]" : "aspect-square")}>
            <Photo name={tile.image} sizes="170px" className="opacity-85" />
            <span className="absolute inset-0 bg-gradient-to-t from-[var(--ink)]/90 via-transparent to-transparent" />
            <span className="absolute inset-x-2 bottom-2 space-y-0.5">
              <span className="meta block text-[0.6rem] text-[var(--sky,#55C2F7)]">{tile.label}</span>
              <span className="line-clamp-2 block text-xs font-semibold">{tile.title}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Tracks({ t, L, playing, toggleAudio }: DiscoverProps) {
  return (
    <ul className="space-y-3" data-testid="preview-tracks">
      {CARDS.filter((c) => c.audio).map((c) => (
        <li key={c.id} className="space-y-2 rounded-3xl bg-[var(--ink)] p-3 text-[var(--bone)]">
          <div className="flex items-center gap-3">
            <span className="relative size-12 shrink-0 overflow-hidden rounded-2xl"><Photo name={c.image} sizes="48px" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{c.title}</span>
              <span className="block truncate text-xs text-white/70">{L(c.sub)}</span>
            </span>
            {c.fresh && <Badge tone="sky">Newcomer</Badge>}
          </div>
          <AudioButton playing={playing === c.id} onClick={() => toggleAudio(c)} t={t} />
        </li>
      ))}
    </ul>
  );
}

function Events({ t, L, saved, toggle, openTicket }: { t: UIText; L: Lx; saved: string[]; toggle: (id: string) => void; openTicket: (id: string) => void }) {
  const mine = saved.map((id) => EVENTS.find((e) => e.id === id)!).filter(Boolean);
  return (
    <div className="space-y-4" data-testid="preview-events">
      {mine.length > 0 && (
        <section>
          <h3 className="meta mb-2 text-foreground">{t.events.yours}</h3>
          <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none]" data-testid="preview-my-events">
            {mine.map((e) => (
              <li key={e.id} className="w-36 shrink-0 rounded-2xl border border-[var(--sky,#55C2F7)] bg-card p-2.5 text-xs">
                <p className="font-semibold">{e.title}</p>
                <p className="text-muted-foreground">{L(e.countdown)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3 className="meta mb-2 text-muted-foreground">{t.events.all}</h3>
        <ul className="space-y-3">
          {EVENTS.map((e) => {
            const on = saved.includes(e.id);
            return (
              <li key={e.id} className="overflow-hidden rounded-3xl border bg-card" data-testid="preview-event">
                <div className="relative aspect-[16/9]">
                  <Photo name={e.image} sizes="340px" />
                  <div className="absolute top-2 left-2 flex gap-1.5">
                    <Badge>{L(e.countdown)}</Badge>
                    {e.tickets && <Badge tone="bone">{L(e.tickets)}</Badge>}
                  </div>
                </div>
                <div className="space-y-1 p-3">
                  <p className="meta text-muted-foreground">{L(e.type)}</p>
                  <p className="truncate font-semibold">{e.title}</p>
                  <p className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden />{L(e.date)}</span>
                    <span className="flex min-w-0 items-center gap-1 truncate"><MapPin className="size-3.5 shrink-0" aria-hidden />{e.place}</span>
                  </p>
                  <div className="flex gap-2 pt-2">
                    <button type="button" onClick={() => toggle(e.id)} aria-pressed={on} className={cn("meta flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border transition-colors", on && "border-[var(--sky,#55C2F7)] bg-[var(--sky,#55C2F7)] text-[var(--ink)]")} data-testid="preview-event-save">
                      <BrandIcon name="pin" filled={on} className="size-4" />{on ? t.events.saved : t.events.save}
                    </button>
                    <button type="button" onClick={() => openTicket(e.id)} className="meta flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary text-primary-foreground" data-testid="preview-event-tickets">
                      <Ticket className="size-4" aria-hidden />{t.events.tickets}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Chances({ t, L, pinned, togglePin }: DiscoverProps) {
  return (
    <section data-testid="preview-chances">
      <h3 className="meta mb-2 text-muted-foreground">{t.chances.title}</h3>
      <ul className="space-y-3">
        {OPPORTUNITIES.map((o) => {
          const on = pinned.has(`call-${o.id}`);
          return (
            <li key={o.id} className="flex gap-3 rounded-3xl border bg-card p-3">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl"><Photo name={o.image} sizes="64px" /></span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm leading-snug font-semibold">{L(o.title)}</p>
                <p className="truncate text-xs text-muted-foreground">{L(o.by)}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={o.soon ? "primary" : "sky"} className="text-[0.6rem]">{L(o.deadline)}</Badge>
                  {o.fee && <span className="text-xs font-semibold">{L(o.fee)}</span>}
                </div>
              </div>
              <button type="button" onClick={() => togglePin(`call-${o.id}`)} aria-pressed={on} aria-label={`${t.actions.save}: ${L(o.title)}`} className={cn("grid size-10 shrink-0 place-items-center self-start rounded-full border transition-colors", on && "border-[var(--sky,#55C2F7)] bg-[var(--sky,#55C2F7)] text-[var(--ink)]")} data-testid="preview-chance-save">
                <BrandIcon name="pin" filled={on} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Funding({ t, L }: DiscoverProps) {
  return (
    <section data-testid="preview-funding">
      <h3 className="meta mb-2 text-muted-foreground">{t.funding.title}</h3>
      <ul className="space-y-3">
        {FUNDING.map((f) => (
          <li key={f.id} className="space-y-1.5 rounded-3xl border bg-card p-4">
            <p className="text-sm font-semibold">{L(f.title)}</p>
            <p className="text-xs text-muted-foreground">{L(f.by)}</p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Badge tone="sky" className="text-[0.6rem]">{L(f.amount)}</Badge>
              <span className="meta rounded-full border px-2.5 py-1 text-[0.6rem] text-muted-foreground">{L(f.deadline)}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-center text-[0.7rem] text-muted-foreground">{t.funding.more}</p>
    </section>
  );
}

function Profiles({ t, L }: DiscoverProps) {
  return (
    <section data-testid="preview-profiles">
      <h3 className="meta mb-2 text-muted-foreground">{t.profiles.title}</h3>
      <ul className="space-y-2">
        {PROFILE_IDS.map(byId).map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-3xl border bg-card p-2.5">
            <span className="relative size-12 shrink-0 overflow-hidden rounded-full"><Photo name={c.image} sizes="48px" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{c.title}</span>
              <span className="block truncate text-xs text-muted-foreground">{L(c.sub)}</span>
            </span>
            <span className="meta inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--sky,#55C2F7)]/25 px-2 py-1 text-[0.6rem]"><BadgeCheck className="size-3.5" aria-hidden />{t.verified}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- Nachrichten

function Messages({ t, chats, openChat, setOpenChat, typing, send, lang }: { t: UIText; chats: Record<string, Msg[]>; openChat: string | null; setOpenChat: (id: string | null) => void; typing: boolean; send: (id: string, text: string) => void; lang: Locale }) {
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const chat = CHATS.find((c) => c.id === openChat);
  const messages = openChat ? chats[openChat] ?? [] : [];
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages.length, typing]);

  if (!chat) {
    return (
      <div className="h-full overflow-y-auto px-3" data-testid="preview-chats">
        <h3 className="poster mb-3 text-3xl">{t.messages.title}</h3>
        <ul className="space-y-1">
          {CHATS.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setOpenChat(c.id)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-muted">
                <span className="relative size-11 shrink-0 overflow-hidden rounded-full"><Photo name={c.image} sizes="44px" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-semibold">{c.name}{c.request && <Badge tone="sky" className="px-2 py-0.5 text-[0.6rem]">{t.messages.requests}</Badge>}</span>
                  <span className="block truncate text-xs text-muted-foreground">{(chats[c.id] ?? []).at(-1)?.text ?? c.preview[lang]}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col" data-testid="preview-chat">
      <div className="flex shrink-0 items-center gap-2 border-b px-2 pb-2">
        <button type="button" onClick={() => setOpenChat(null)} aria-label={t.messages.back} className="grid size-9 place-items-center rounded-full hover:bg-muted"><ChevronLeft className="size-5" aria-hidden /></button>
        <span className="relative size-8 overflow-hidden rounded-full"><Photo name={chat.image} sizes="32px" /></span>
        <span className="truncate text-sm font-semibold">{chat.name}</span>
      </div>
      <div ref={list} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3" aria-live="polite">
        {messages.map((m, i) => (
          <p key={i} className={cn("max-w-[80%] rounded-3xl px-3.5 py-2 text-sm", m.me ? "ml-auto rounded-br-md bg-[var(--sky,#55C2F7)] text-[var(--ink)]" : "rounded-bl-md bg-muted")} data-testid={m.me ? "msg-me" : "msg-them"}>{m.text}</p>
        ))}
        {typing && <p className="text-xs text-muted-foreground">{chat.name} {t.messages.typing}</p>}
      </div>
      <form
        className="flex shrink-0 gap-2 border-t p-2"
        onSubmit={(e) => {
          e.preventDefault();
          const text = draft.trim();
          if (!text) return;
          send(chat.id, text);
          setDraft("");
        }}
      >
        <label className="sr-only" htmlFor="pv-msg">{t.messages.placeholder}</label>
        <input id="pv-msg" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t.messages.placeholder} className="h-10 min-w-0 flex-1 rounded-full border bg-transparent px-4 text-sm focus-visible:border-[var(--sky,#55C2F7)] focus-visible:outline-none" autoComplete="off" />
        <button type="submit" aria-label={t.messages.send} className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground"><Send className="size-4" aria-hidden /></button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------- Profil

function Profile({ t, L, tab, setTab, onEdit, playing, toggleAudio }: { t: UIText; L: Lx; tab: "posts" | "tracks" | "events"; setTab: (x: "posts" | "tracks" | "events") => void; onEdit: () => void; playing: string | null; toggleAudio: (c: Card) => void }) {
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-width:none]" data-testid="preview-profile">
      <div className="flex items-center gap-4">
        <span className="relative size-20 shrink-0 overflow-hidden rounded-full ring-2 ring-[var(--sky,#55C2F7)] ring-offset-2 ring-offset-background"><Photo name={PROFILE.image} sizes="80px" /></span>
        <dl className="grid flex-1 grid-cols-3 text-center">
          {PROFILE.stats.map((s) => (
            <div key={s.value}><dt className="sr-only">{L(s.label)}</dt><dd className="font-semibold">{s.value}</dd><dd aria-hidden className="text-[0.65rem] text-muted-foreground">{L(s.label)}</dd></div>
          ))}
        </dl>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-2 text-sm font-semibold">{PROFILE.name} <span className="meta inline-flex items-center gap-1 rounded-full bg-[var(--sky,#55C2F7)]/25 px-2 py-0.5 whitespace-nowrap" data-testid="preview-verified"><BadgeCheck className="size-3.5" aria-hidden />{t.verified}</span> <span className="font-normal text-muted-foreground">{PROFILE.handle}</span></p>
      <p className="text-xs text-muted-foreground">{L(PROFILE.bio)}</p>
      <button type="button" onClick={onEdit} className="meta mt-3 h-9 w-full rounded-full border">{t.profile.edit}</button>
      <ul className="mt-4 flex gap-3 overflow-x-auto [scrollbar-width:none]">
        {PROFILE.highlights.map((h, i) => (
          <li key={h.de} className="flex shrink-0 flex-col items-center gap-1 text-[0.65rem]">
            <span className="relative size-14 overflow-hidden rounded-full ring-2 ring-[var(--sky,#55C2F7)] ring-offset-2 ring-offset-background"><Photo name={PROFILE.grid[i]} sizes="56px" /></span>{L(h)}
          </li>
        ))}
      </ul>
      <div role="tablist" className="mt-4 grid grid-cols-3 rounded-full bg-muted p-0.5 text-xs">
        {(["posts", "tracks", "events"] as const).map((k) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("rounded-full py-1.5 transition-colors", tab === k ? "bg-[var(--sky,#55C2F7)] font-semibold text-[var(--ink)]" : "text-muted-foreground")}>{t.profile[k]}</button>
        ))}
      </div>
      {tab === "posts" && (
        <ul className="mt-2 grid grid-cols-3 gap-1">
          {PROFILE.grid.map((img, i) => <li key={i} className="relative aspect-square overflow-hidden rounded-xl"><Photo name={img} sizes="110px" /></li>)}
        </ul>
      )}
      {tab === "tracks" && (
        <ul className="mt-3 space-y-2">
          {PROFILE.tracks.map((id) => {
            const c = byId(id);
            return <li key={id} className="rounded-3xl bg-[var(--ink)] p-2 text-[var(--bone)]"><p className="mb-2 px-2 pt-1 text-sm font-semibold">{c.title}</p><AudioButton playing={playing === c.id} onClick={() => toggleAudio(c)} t={t} /></li>;
          })}
        </ul>
      )}
      {tab === "events" && (
        <ul className="mt-3 space-y-2">
          {EVENTS.slice(0, 2).map((e) => <li key={e.id} className="rounded-2xl border bg-card p-3 text-sm"><p className="font-semibold">{e.title}</p><p className="text-xs text-muted-foreground">{L(e.date)} · {e.place}</p></li>)}
        </ul>
      )}
    </div>
  );
}
