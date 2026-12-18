import { WAITLIST_API, WAITLIST_LIMITS } from "@/lib/brand";

// Anbindung der Warteliste an die App. NUR hier stehen Adresse, Feldnamen und Ablauf der Schnittstelle.
//
// 1. POST <url>           Angaben und Liste der Dateien als JSON, Antwort { id, token, uploads: [{ url }] } in derselben Reihenfolge
// 2. PUT  uploads[i].url  jede Datei direkt in den privaten Speicher (Vercel nimmt pro Anfrage höchstens ca. 4,5 MB an)
// 3. POST <url>/fertig    { id, token }, erst danach verschickt die App die Bestätigungsmail
//                         skipMissing: true = ohne fehlende oder ungültige Dateien abschließen
// Fehler: Status 4xx/5xx mit { error: "<code>", field?: "name" | "links.spotify" | "files[1]" … }
// Vollständig beschrieben im App-Repo: docs/warteliste-schnittstelle.md

export type FileKind = "image" | "audio";
export type LinkKey = "instagram" | "spotify" | "soundcloud" | "website";
// roles: 1 bis 4 Kontotypen. role = erste Rolle, für die Schnittstelle vor der Umstellung auf roles.
export type Entry = {
  name: string; email: string; roles: string[]; role: string; city: string; genres: string[]; bio: string;
  links: Partial<Record<LinkKey, string>>; consent: true; locale: "de" | "en"; website: string; captchaToken: string;
  files: { kind: FileKind; name: string; type: string; size: number }[];
};
export type Session = { id: string; token: string; uploads: { url: string }[] };

export class ApiError extends Error {
  constructor(public code: string, public status = 0, public field?: string) { super(code); }
}

declare global {
  interface Window {
    __WAITLIST_OVERRIDE__?: { url: string; siteKey: string }; // nur für automatische Tests (Playwright)
  }
}
export const apiConfig = () => (typeof window !== "undefined" && window.__WAITLIST_OVERRIDE__) || { url: WAITLIST_API.url as string, siteKey: WAITLIST_API.turnstileSiteKey as string };

async function post<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "omit", signal: AbortSignal.timeout(30_000) });
  } catch {
    throw new ApiError("network");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; field?: string };
  if (!res.ok || data.error) throw new ApiError(data.error ?? "generic", res.status, data.field);
  return data as T;
}

export const createEntry = (entry: Entry) => post<Session>(apiConfig().url, entry);
export const finishEntry = ({ id, token }: Session, skipMissing: boolean) => post<unknown>(`${apiConfig().url}/fertig`, { id, token, ...(skipMissing && { skipMissing }) });
export const fileIndex = (field = "") => Number(/^files\[(\d+)\]/.exec(field)?.[1] ?? -1);

// XMLHttpRequest statt fetch, weil nur das den Fortschritt beim Hochladen meldet
export function uploadFile(url: string, file: File, type: string, onProgress: (loaded: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (e) => onProgress(Math.min(e.loaded, file.size));
    // „Duplicate“: Beim letzten Versuch kam die Datei an, nur die Antwort nicht mehr zurück
    const there = () => xhr.status === 409 || (xhr.status === 400 && /duplicate|already exists/i.test(xhr.responseText));
    xhr.onload = () => ((xhr.status >= 200 && xhr.status < 300) || there() ? resolve() : reject(new ApiError("upload", xhr.status)));
    xhr.onerror = () => reject(new ApiError("network"));
    xhr.send(file);
  });
}

// Erlaubte Formate nach Endung; der Browser kennt den Typ nicht immer (z. B. leer bei .m4a)
const TYPES: Record<FileKind, Record<string, string>> = {
  image: { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" },
  audio: { mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", aac: "audio/aac" },
};
export const ACCEPT: Record<FileKind, string> = {
  image: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
  audio: "audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,audio/aac,.mp3,.wav,.m4a,.aac",
};
export const fileType = (kind: FileKind, file: File): string | undefined => TYPES[kind][file.name.split(".").pop()?.toLowerCase() ?? ""];

export function checkFile(kind: FileKind, file: File): "fileType" | "fileSize" | "fileEmpty" | null {
  if (!fileType(kind, file)) return "fileType";
  if (file.size === 0) return "fileEmpty";
  return file.size > WAITLIST_LIMITS[kind].mb * 1024 * 1024 ? "fileSize" : null;
}

export const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

const HOST: Partial<Record<LinkKey, string>> = { spotify: "spotify.com", soundcloud: "soundcloud.com" };
// Gleiche Regeln wie die App. „@name“ bei Instagram wird zur Profiladresse, fehlendes https:// wird ergänzt. null = ungültig, "" = leer
export function normalizeLink(key: LinkKey, raw: string): string | null {
  const s = raw.trim();
  if (!s) return "";
  if (key === "instagram") {
    const h = (/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)\/?(?:[?#].*)?$/i.exec(s)?.[1] ?? s.replace(/^@/, "")).toLowerCase();
    return /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z0-9._]{1,30}$/.test(h) && h !== "instagram.com" ? `https://instagram.com/${h}` : null;
  }
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const host = HOST[key];
    if (host && u.hostname !== host && !u.hostname.endsWith(`.${host}`)) return null;
    return /^[^\s]+\.[a-z]{2,}$/i.test(u.hostname) && u.href.length <= WAITLIST_LIMITS.link ? u.href : null;
  } catch {
    return null;
  }
}
