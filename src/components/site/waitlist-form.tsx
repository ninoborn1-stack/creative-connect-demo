"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Check, FileAudio, ImageIcon, Loader2, MailCheck, Plus, X } from "lucide-react";
import { WAITLIST_LIMITS as MAX } from "@/lib/brand";
import { href, type Dict, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useSearchParam } from "@/components/site/brevo";
import { fieldClass } from "@/components/site/form-parts";
import { Turnstile } from "@/components/site/turnstile";
import { ACCEPT, apiConfig, ApiError, checkFile, createEntry, fileIndex, fileType, finishEntry, normalizeLink, uploadFile, validEmail, type FileKind, type LinkKey, type Session } from "@/components/site/waitlist-api";

// Warteliste: Angaben, bis zu 5 Bilder und 2 Audiodateien, Einwilligung, Turnstile. Ablauf der Schnittstelle: waitlist-api.ts.
// Rollen (1 bis 4) als Chips, die erste per URL vorbelegbar (?rolle=artist). Alte Links mit den früheren Werten werden umgelenkt.
const LEGACY_ROLES: Record<string, string> = { venue: "studio", veranstalter: "organizer", unternehmen: "company", producer: "artist" };
const LINKS: [LinkKey, string, string][] = [
  ["instagram", "Instagram", "@name"], ["spotify", "Spotify", "open.spotify.com/artist/…"], ["soundcloud", "SoundCloud", "soundcloud.com/name"], ["website", "", "name.de"],
];
type Item = { id: number; kind: FileKind; file: File; preview?: string; loaded: number; status: "ready" | "uploading" | "done" | "failed" };
type FieldKey = "name" | "email" | "role" | "city" | "genres" | "bio" | "consent" | FileKind | LinkKey;
type Errors = Partial<Record<FieldKey, string>>;
const ORDER: FieldKey[] = ["name", "email", "role", "city", "genres", "bio", "instagram", "spotify", "soundcloud", "website", "image", "audio", "consent"];
let nextId = 1;
const CHIP = "relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-foreground/30 px-4 text-base transition-colors select-none has-checked:border-[var(--sky)] has-checked:bg-[var(--sky)] has-checked:text-[var(--ink)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--sky)] sm:text-sm";
// Dateigröße lesbar: unter 1 MB in KB, sonst MB mit einer Nachkommastelle
const size = (bytes: number, lang: Locale) => bytes < 1024 * 1024
  ? `${Math.max(1, Math.round(bytes / 1024)).toLocaleString(lang)} KB`
  : `${(bytes / 1024 / 1024).toLocaleString(lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB`;

export function WaitlistForm({ lang, t, intro }: { lang: Locale; t: Dict["waitlistPage"]; intro: React.ReactNode }) {
  const f = t.form, id = useId();
  const [phase, setPhase] = useState<"idle" | "sending" | "uploading" | "success">("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [bio, setBio] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [sentTo, setSentTo] = useState("");
  const [locked, setLocked] = useState(false); // Angaben sind schon bei der App, nur Dateien fehlen noch
  const [touched, setTouched] = useState(false); // erst dann wird Turnstile geladen
  const [round, setRound] = useState(0);
  const token = useRef("");
  const session = useRef<{ s: Session; urls: Map<number, string> } | null>(null);
  const busy = phase === "sending" || phase === "uploading";

  const raw = useSearchParam("rolle");
  const preset = raw ? LEGACY_ROLES[raw] ?? raw : "";
  const [chosen, setChosen] = useState<string[] | null>(null);
  const roles = chosen ?? (preset in f.roles ? [preset] : []);

  const onToken = useCallback((v: string) => { token.current = v; }, []);
  useEffect(() => {
    if (!busy) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => window.removeEventListener("beforeunload", stay);
  }, [busy]);

  const clear = (k: FieldKey) => setErrors((e) => { if (!e[k]) return e; const rest = { ...e }; delete rest[k]; return rest; });
  const patch = (itemId: number, p: Partial<Item>) => setItems((all) => all.map((x) => (x.id === itemId ? { ...x, ...p } : x)));
  const fieldId = (k: FieldKey) => `${id}-${k}`;
  const describe = (k: FieldKey, hint = false) => [errors[k] && `${fieldId(k)}-error`, hint && `${fieldId(k)}-hint`].filter(Boolean).join(" ") || undefined;

  function addFiles(kind: FileKind, list: FileList | null) {
    const free = MAX[kind].count - items.filter((x) => x.kind === kind).length;
    const good: Item[] = [], bad: string[] = [];
    for (const file of Array.from(list ?? [])) {
      const code = checkFile(kind, file);
      if (code) bad.push(f.errors[code].replace("{name}", file.name).replace("{max}", String(MAX[kind].mb)));
      else good.push({ id: nextId++, kind, file, loaded: 0, status: "ready" });
    }
    if (good.length > free) bad.push(f.errors.fileCount.replace("{max}", String(MAX[kind].count)));
    const kept = good.slice(0, Math.max(0, free)).map((x) => (kind === "image" ? { ...x, preview: URL.createObjectURL(x.file) } : x));
    setItems((all) => [...all, ...kept]);
    if (bad.length) setErrors((e) => ({ ...e, [kind]: bad.join(" ") })); else clear(kind);
  }
  function removeFile(item: Item) {
    if (item.preview) URL.revokeObjectURL(item.preview);
    setItems((all) => all.filter((x) => x.id !== item.id));
    clear(item.kind);
    document.getElementById(fieldId(item.kind))?.focus();
  }

  const linkError = (k: LinkKey) => (k === "spotify" || k === "soundcloud" ? f.errors.linkHost.replace("{name}", LINKS.find(([x]) => x === k)![1]) : f.errors.link);
  // Die App prüft den echten Inhalt der Datei, nicht nur Endung und Größe
  function fileError(code: string, x: Item) {
    const text = { file_type: f.errors.fileType, file_too_large: f.errors.fileSize, too_many_files: f.errors.fileCount }[code] ?? f.errors.upload;
    return text.replace("{name}", x.file.name).replace("{max}", String(code === "too_many_files" ? MAX[x.kind].count : MAX[x.kind].mb));
  }
  const general = (e: ApiError) => (e.status === 429 ? f.errors.rate : e.status === 503 ? f.errors.busy : e.code === "network" ? f.errors.network : e.code === "captcha" ? f.errors.captcha : f.errors.generic);

  function fail(next: Errors, message: string) {
    setErrors(next); setProblem(message); setPhase("idle");
    const first = ORDER.find((k) => next[k]);
    if (first) requestAnimationFrame(() => document.getElementById(fieldId(first))?.focus());
  }

  async function submit(form: HTMLFormElement) {
    if (busy) return;
    const data = new FormData(form);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    setProblem("");

    if (!session.current) {
      const next: Errors = {};
      const entry = { name: get("name"), email: get("email").toLowerCase(), roles, role: roles[0] ?? "", city: get("city"), genres, bio: bio.trim() };
      if (!entry.name) next.name = f.errors.name;
      if (!validEmail(entry.email)) next.email = f.errors.email;
      if (!roles.length || roles.length > MAX.roles) next.role = f.errors.role;
      if (!entry.city) next.city = f.errors.city;
      if (entry.bio.length > MAX.bio) next.bio = f.errors.bio;
      const links: Partial<Record<LinkKey, string>> = {};
      for (const [k] of LINKS) {
        const v = normalizeLink(k, get(`link-${k}`));
        if (v === null) next[k] = linkError(k); else if (v) links[k] = v;
      }
      if (!data.get("consent")) next.consent = f.errors.consent;
      if (Object.keys(next).length) return fail(next, f.errors.summary);
      setErrors({});
      if (get("extra-info")) { setSentTo(entry.email); return setPhase("success"); } // Honigtopf: still „Erfolg“, nichts senden
      const cfg = apiConfig();
      if (!cfg.url) return setProblem(f.errors.closed);
      if (cfg.siteKey && !token.current) return setProblem(f.errors.captcha);

      setPhase("sending");
      try {
        const s = await createEntry({
          ...entry, links, consent: true, locale: lang, website: "", captchaToken: token.current,
          files: items.map((x) => ({ kind: x.kind, name: x.file.name, type: fileType(x.kind, x.file)!, size: x.file.size })),
        });
        if (items.length && (s.uploads?.length ?? 0) < items.length) throw new ApiError("generic");
        session.current = { s, urls: new Map(items.map((x, i) => [x.id, s.uploads[i].url])) };
        setLocked(true); setSentTo(entry.email);
      } catch (e) {
        token.current = ""; setRound((n) => n + 1);
        const err = e instanceof ApiError ? e : new ApiError("generic");
        const file = items[fileIndex(err.field)];
        if (file) return fail({ [file.kind]: fileError(err.code, file) }, f.errors.summary);
        const key = err.field?.replace(/^links\./, "").replace(/\[.*$/, "").replace(/^roles$/, "role") as FieldKey | undefined;
        if (key && ORDER.includes(key)) return fail({ [key]: (f.errors as Record<string, string>)[key] ?? linkError(key as LinkKey) }, f.errors.summary);
        return fail({}, general(err));
      }
    }

    const { s, urls } = session.current!;
    const open = items.filter((x) => x.status !== "done");
    let failed = 0, offline = false, expired = false;
    if (open.length) setPhase("uploading");
    for (const x of open) { // nacheinander, das ist im Mobilfunknetz am zuverlässigsten
      patch(x.id, { status: "uploading", loaded: 0 });
      try {
        await uploadFile(urls.get(x.id)!, x.file, fileType(x.kind, x.file)!, (loaded) => patch(x.id, { loaded }));
        patch(x.id, { status: "done", loaded: x.file.size });
      } catch (e) {
        failed++;
        if (e instanceof ApiError) { offline ||= e.code === "network"; expired ||= e.status >= 400 && e.status < 500; }
        patch(x.id, { status: "failed", loaded: 0 });
      }
    }
    if (failed) {
      if (expired) startOver(); // Upload-Adresse abgelaufen oder abgelehnt: beim nächsten Versuch ganz neu anfangen
      return fail({}, offline ? f.errors.network : f.errors.upload);
    }
    setPhase("sending");
    try {
      await finishEntry(s, urls.size > items.length); // nach einem Fehler entfernte Dateien fehlen mit Absicht
      setPhase("success");
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError("generic");
      const bad = items.find((x) => x.id === [...urls.keys()][fileIndex(err.field)]);
      if (bad) { // Datei fehlt oder passt nicht: entfernen oder noch mal hochladen, die Angaben sind schon da
        patch(bad.id, { status: "failed", loaded: 0 });
        return fail(err.code === "file_missing" ? {} : { [bad.kind]: fileError(err.code, bad) }, f.errors.upload);
      }
      if (err.status >= 400 && err.status < 500 && err.status !== 429) startOver();
      fail({}, general(err));
    }
  }
  function startOver() {
    session.current = null; token.current = "";
    setLocked(false); setRound((n) => n + 1);
    setItems((all) => all.map((x) => (x.status === "done" ? { ...x, status: "ready", loaded: 0 } : x)));
  }

  if (phase === "success") return <WaitlistSuccess t={f} email={sentTo} eyebrow={t.eyebrow} />;

  const field = (k: FieldKey) => cn(fieldClass(), errors[k] && "border-[var(--red-text)]");
  const err = (k: FieldKey) => errors[k] && <p id={`${fieldId(k)}-error`} className="text-base text-[var(--red-text)] sm:text-sm" data-testid={`error-${k}`}>{errors[k]}</p>;
  const aria = (k: FieldKey, hint = false) => ({ id: fieldId(k), "aria-invalid": errors[k] ? true : undefined, "aria-describedby": describe(k, hint) });
  const total = items.reduce((n, x) => n + x.file.size, 0), loaded = items.reduce((n, x) => n + x.loaded, 0);
  const percent = total ? Math.round((loaded / total) * 100) : 0;
  const [consentBefore, consentAfter = ""] = f.consent.split("{privacy}");
  const label = (k: FieldKey, text: string, optional = false) => (
    <label htmlFor={fieldId(k)} className="meta block">{text}{optional && <span className="text-muted-foreground"> ({f.optional})</span>}</label>
  );

  return (
    <>
      {intro}
      <form
        noValidate onSubmit={(e) => { e.preventDefault(); submit(e.currentTarget); }}
        onFocus={() => setTouched(true)} onPointerDown={() => setTouched(true)}
        aria-busy={busy} className="relative mt-12 max-w-xl space-y-10" data-testid="waitlist-form"
      >
        <fieldset disabled={busy || locked} className="min-w-0 space-y-5 disabled:opacity-60">
          <legend className="mb-5 text-2xl font-semibold tracking-tight">{f.aboutTitle}</legend>
          <div className="space-y-1.5">
            {label("name", f.name)}
            <input {...aria("name")} name="name" type="text" required maxLength={MAX.name} autoComplete="name" placeholder={f.namePlaceholder} onChange={() => clear("name")} className={field("name")} />
            {err("name")}
          </div>
          <div className="space-y-1.5">
            {label("email", f.email)}
            <input {...aria("email")} name="email" type="email" required maxLength={254} autoComplete="email" inputMode="email" autoCapitalize="none" placeholder={f.emailPlaceholder} onChange={() => clear("email")} className={field("email")} />
            {err("email")}
          </div>
          <div role="group" aria-labelledby={`${id}-role-label`} aria-describedby={describe("role", true)} className="space-y-2">
            <p id={`${id}-role-label`} className="meta">{f.role}</p>
            <p id={`${fieldId("role")}-hint`} className="text-base text-muted-foreground sm:text-sm">{f.roleHint}</p>
            <div className="flex flex-wrap gap-2" id={fieldId("role")} tabIndex={-1} data-testid="roles">
              {Object.entries(f.roles).map(([value, text]) => {
                const on = roles.includes(value), full = roles.length >= MAX.roles && !on;
                return (
                  <label key={value} className={cn(CHIP, errors.role && "border-[var(--red-text)]", full && "pointer-events-none opacity-50")}>
                    <input type="checkbox" name="roles" value={value} checked={on} disabled={full} aria-invalid={errors.role ? true : undefined} onChange={(e) => { setChosen(e.target.checked ? [...roles, value] : roles.filter((x) => x !== value)); clear("role"); }} className="absolute inset-0 cursor-pointer opacity-0" />{text}
                  </label>
                );
              })}
            </div>
            {err("role")}
          </div>
          <div className="space-y-1.5">
            {label("city", f.city)}
            <input {...aria("city")} name="city" type="text" required maxLength={MAX.city} autoComplete="address-level2" placeholder={f.cityPlaceholder} onChange={() => clear("city")} className={field("city")} />
            {err("city")}
          </div>
        </fieldset>

        <fieldset disabled={busy || locked} className="min-w-0 space-y-5 disabled:opacity-60">
          <legend className="mb-5 text-2xl font-semibold tracking-tight">{f.workTitle}</legend>
          <div role="group" aria-labelledby={`${id}-genres-label`} className="space-y-2">
            <p id={`${id}-genres-label`} className="meta">{f.genres} <span className="text-muted-foreground">({f.optional})</span></p>
            <p className="text-base text-muted-foreground sm:text-sm">{f.genresHint}</p>
            <div className="flex flex-wrap gap-2" id={fieldId("genres")} tabIndex={-1}>
              {Object.entries(f.genreLabels).map(([value, text]) => (
                <label key={value} className={cn(CHIP, genres.length >= MAX.genres && !genres.includes(value) && "pointer-events-none opacity-50")}>
                  <input type="checkbox" name="genres" value={value} checked={genres.includes(value)} disabled={genres.length >= MAX.genres && !genres.includes(value)} onChange={(e) => { setGenres(e.target.checked ? [...genres, value] : genres.filter((g) => g !== value)); clear("genres"); }} className="absolute inset-0 cursor-pointer opacity-0" />{text}
                </label>
              ))}
            </div>
            {err("genres")}
          </div>
          <div className="space-y-1.5">
            {label("bio", f.bio, true)}
            <textarea {...aria("bio", true)} name="bio" rows={4} maxLength={MAX.bio} value={bio} onChange={(e) => { setBio(e.target.value); clear("bio"); }} placeholder={f.bioPlaceholder} className={cn(field("bio"), "h-auto min-h-28 py-3")} />
            <p id={`${fieldId("bio")}-hint`} className="text-right text-sm text-muted-foreground tabular-nums">{bio.length} / {MAX.bio}</p>
            {err("bio")}
          </div>
          <div role="group" aria-labelledby={`${id}-links-label`} className="space-y-3">
            <p id={`${id}-links-label`} className="meta">{f.links} <span className="text-muted-foreground">({f.optional})</span></p>
            {LINKS.map(([k, name, placeholder]) => (
              <div key={k} className="space-y-1.5">
                <div className="grid items-center gap-x-3 gap-y-1 sm:grid-cols-[7rem_1fr]">
                  <label htmlFor={fieldId(k)} className="text-base text-muted-foreground sm:text-sm">{name || f.website}</label>
                  <input {...aria(k)} name={`link-${k}`} type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={MAX.link} placeholder={placeholder} onChange={() => clear(k)} className={field(k)} />
                </div>
                {err(k)}
              </div>
            ))}
          </div>
        </fieldset>

        <div className="space-y-6">
          {(["image", "audio"] as const).map((kind) => {
            const mine = items.filter((x) => x.kind === kind);
            const Icon = kind === "image" ? ImageIcon : FileAudio;
            return (
              <div key={kind} role="group" aria-labelledby={`${fieldId(kind)}-label`} className="space-y-2" data-testid={`files-${kind}`}>
                <p id={`${fieldId(kind)}-label`} className="meta">{kind === "image" ? f.images : f.audio} <span className="text-muted-foreground">({f.optional})</span></p>
                <p id={`${fieldId(kind)}-hint`} className="text-base text-muted-foreground sm:text-sm">{kind === "image" ? f.imagesHint : f.audioHint}</p>
                {mine.length > 0 && (
                  <ul className="space-y-2">
                    {mine.map((x) => (
                      <li key={x.id} className={cn("flex min-w-0 items-center gap-3 rounded-2xl border border-foreground/20 p-2", x.status === "failed" && "border-[var(--red-text)]")} data-status={x.status}>
                        {x.preview
                          // eslint-disable-next-line @next/next/no-img-element -- lokale Vorschau aus dem Browser (blob:)
                          ? <img src={x.preview} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
                          : <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[var(--sky)]/10"><Icon className="size-5 text-[var(--sky)]" aria-hidden /></span>}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-base sm:text-sm">{x.file.name}</span>
                          <span className="block text-sm text-muted-foreground tabular-nums">
                            {x.status === "uploading" ? `${Math.round((x.loaded / x.file.size) * 100)} %` : size(x.file.size, lang)}
                          </span>
                        </span>
                        {x.status === "done" ? <span className="grid size-11 shrink-0 place-items-center"><Check className="size-5 text-[var(--sky)]" aria-label={f.uploaded} /></span>
                          : x.status === "uploading" ? <span className="grid size-11 shrink-0 place-items-center"><Loader2 className="size-5 animate-spin text-[var(--sky)]" aria-hidden /></span>
                          : <button type="button" disabled={busy} onClick={() => removeFile(x)} aria-label={f.remove.replace("{name}", x.file.name)} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-foreground/10 disabled:opacity-50"><X className="size-5" aria-hidden /></button>}
                      </li>
                    ))}
                  </ul>
                )}
                {mine.length < MAX[kind].count && !locked && (
                  <label className={cn("relative flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-foreground/40 px-4 py-3 text-base transition-colors hover:border-[var(--sky)] has-focus-visible:border-[var(--sky)] has-focus-visible:outline-2 has-focus-visible:outline-[var(--sky)]", errors[kind] && "border-[var(--red-text)]", busy && "pointer-events-none opacity-60")}>
                    <Plus className="size-5 text-[var(--sky)]" aria-hidden />{kind === "image" ? f.imagesAdd : f.audioAdd}
                    <input {...aria(kind, true)} type="file" multiple accept={ACCEPT[kind]} disabled={busy} onChange={(e) => { addFiles(kind, e.target.files); e.target.value = ""; }} className="absolute inset-0 cursor-pointer opacity-0" />
                  </label>
                )}
                {err(kind)}
              </div>
            );
          })}
          <p className="text-base text-muted-foreground sm:text-sm">{f.rights}</p>
        </div>

        <div className="space-y-5 border-t pt-8">
          <p className="text-base text-muted-foreground sm:text-sm" data-testid="privacy-short">{f.privacyShort}</p>
          <div className="space-y-2">
            <label className="flex items-start gap-3 text-base text-muted-foreground sm:text-sm">
              <input {...aria("consent")} type="checkbox" name="consent" value="1" required disabled={busy || locked} onChange={() => clear("consent")} className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" data-testid="consent" />
              <span>{consentBefore}<Link href={href(lang, "datenschutz")} target="_blank" className="underline underline-offset-4 hover:text-foreground">{t.privacyLink}</Link>{consentAfter}</span>
            </label>
            {err("consent")}
          </div>
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor={`${id}-hp`}>{f.honeypot}</label>
            <input id={`${id}-hp`} name="extra-info" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          {/* Platz immer freihalten: Lädt Turnstile erst beim Tippen auf den Knopf, darf dieser nicht wegrutschen. Schmal ist das Widget höher. */}
          <div className="min-h-[65px] max-[331px]:min-h-[140px]">
            {touched && !locked && apiConfig().siteKey && <Turnstile key={round} siteKey={apiConfig().siteKey} lang={lang} onToken={onToken} />}
          </div>

          {phase === "uploading" && (
            <div className="space-y-2" data-testid="upload-progress">
              <div className="flex justify-between gap-4 text-base tabular-nums sm:text-sm"><span>{f.uploading}</span><span>{percent} %</span></div>
              <div role="progressbar" aria-label={f.uploading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 overflow-hidden rounded-full bg-foreground/15">
                <div className="h-full rounded-full bg-[var(--sky)] transition-[width] duration-300" style={{ width: `${percent}%` }} />
              </div>
              <p className="text-base text-muted-foreground sm:text-sm">{f.keepOpen}</p>
            </div>
          )}
          <p role="alert" className="text-base text-[var(--red-text)] empty:hidden" data-testid="form-status">{problem}</p>
          <button type="submit" disabled={busy} className="bubble meta inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-primary-foreground transition-[background-color,transform] hover:bg-[color-mix(in_oklch,var(--primary)_88%,white)] active:scale-[0.98] disabled:opacity-70">
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {busy ? f.sending : locked ? f.retry : f.submit}
          </button>
        </div>
      </form>
    </>
  );
}

// Bestätigungsseite: ersetzt Überschrift und Formular, der Fokus springt auf die neue Überschrift
function WaitlistSuccess({ t, email, eyebrow }: { t: Dict["waitlistPage"]["form"]; email: string; eyebrow: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); ref.current?.focus({ preventScroll: true }); }, []);
  const [before, after = ""] = t.successText.split("{email}");
  return (
    <div data-testid="form-success">
      <p className="meta flex items-center gap-3 text-[var(--sky)]"><MailCheck className="size-5" aria-hidden />{eyebrow}</p>
      <h1 ref={ref} id="wl-title" tabIndex={-1} className="poster mt-8 text-[clamp(2.2rem,8vw,8rem)] outline-none lg:text-[clamp(3rem,4.4vw,5.6rem)]">{t.successTitle}</h1>
      <p className="mt-8 max-w-lg text-lg">{before}<strong className="font-semibold [overflow-wrap:anywhere]">{email}</strong>{after}</p>
      <p className="mt-4 max-w-lg text-muted-foreground">{t.successSpam}</p>
    </div>
  );
}
