import { logger } from "./logger";
import https from "node:https";
import http from "node:http";

interface CacheEntry { at: number; url: string | null }
const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 8 * 60 * 60 * 1000; // 8 hours

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

// Use Node's native https agent with rejectUnauthorized:false to handle sites
// with expired/self-signed certs (scraping only — never for user data).
const insecureAgent = new https.Agent({ rejectUnauthorized: false });

function get(url: string, ms = 8000): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    const mod = url.startsWith("https") ? https : http;
    const req = mod.get(
      url,
      {
        agent: url.startsWith("https") ? insecureAgent : undefined,
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "ar,en;q=0.5",
          Referer: "https://www.google.com/",
        },
      },
      (res) => {
        // Follow redirects (max 3)
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          clearTimeout(timer);
          req.destroy();
          const next = new URL(res.headers.location, url).href;
          get(next, ms).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode && res.statusCode >= 400) {
          clearTimeout(timer);
          req.destroy();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          clearTimeout(timer);
          resolve(Buffer.concat(chunks).toString("utf-8"));
        });
        res.on("error", (e) => { clearTimeout(timer); reject(e); });
      },
    );
    req.on("error", (e) => { clearTimeout(timer); reject(e); });
  });
}

// Extract embeddable player iframe src from HTML
function extractEmbed(html: string): string | null {
  // Video hosts that allow iframe embedding
  const hostPattern =
    "(dood\\.|doodstream|streamlare|streamtape|vidmoly|vidbom|ok\\.ru|mystream|filemoon|streamvid|voe\\.sx|upstream|uqload|fembed|yourupload|mixdrop|mp4upload|streamhub)";

  const patterns = [
    // Player container with iframe inside
    new RegExp(
      `<div[^>]*(?:player|watch|embed|video-box)[^>]*>[\\s\\S]{0,1000}?<iframe[^>]+src="(https?://[^"]+)"`,
      "i",
    ),
    // Any iframe with a known video host
    new RegExp(
      `<iframe[^>]+src="(https?://[^"]*${hostPattern}[^"]*)"`,
      "i",
    ),
    // data-src / data-embed attributes  
    new RegExp(
      `data-(?:src|embed|video)="(https?://[^"]*${hostPattern}[^"]*)"`,
      "i",
    ),
    // HLS stream (m3u8) in JS player config
    /(?:file|src|source):\s*["'](https?:\/\/[^"']+\.m3u8[^"']*)/i,
  ];

  for (const p of patterns) {
    const m = html.match(p);
    if (m?.[1] && m[1].startsWith("http")) return m[1];
  }
  return null;
}

// Find best matching link for a set of title keywords
function findBestLink(html: string, domain: string, keywords: string[]): string | null {
  const re = /href="(https?:\/\/[^"]+)"[^>]*>([^<]{0,120})/gi;
  let m: RegExpExecArray | null;
  let best: [number, string] | null = null;

  while ((m = re.exec(html)) !== null) {
    const href = m[1]!;
    const text = (m[2] ?? "").trim();
    if (!href.includes(domain)) continue;
    if (/\/page\/|\/tag\/|\/cat\/|\?p=|#|\/search\/|\/genre\//.test(href)) continue;
    const score = keywords.filter(
      (k) => text.includes(k) || href.toLowerCase().includes(encodeURIComponent(k).toLowerCase()),
    ).length;
    if (score > (best?.[0] ?? -1)) best = [score, href];
  }
  return best?.[1] ?? null;
}

// ── Faselhd ──────────────────────────────────────────────────────────────────
async function tryFaselhd(
  title: string,
  type: "movie" | "tv",
  season?: number,
  episode?: number,
): Promise<string | null> {
  const searchHtml = await get(
    `https://faselhd.cam/?s=${encodeURIComponent(title)}`,
  );
  const keywords = title.split(/\s+/).filter((w) => w.length > 2);
  const showUrl = findBestLink(searchHtml, "faselhd.cam", keywords);
  if (!showUrl) return null;

  if (type === "movie") {
    return extractEmbed(await get(showUrl));
  }

  // TV: try common episode URL patterns
  const base = showUrl.replace(/\/$/, "");
  const slug = base.split("/").pop() ?? "";
  const s = season ?? 1;
  const e = episode ?? 1;

  const candidates = [
    `${base}/season-${s}/episode-${e}/`,
    `https://faselhd.cam/${slug}-season-${s}-episode-${e}/`,
    `https://faselhd.cam/episode/${slug}-s${String(s).padStart(2, "0")}e${String(e).padStart(2, "0")}/`,
    `https://faselhd.cam/episode/${slug}-s${s}e${e}/`,
  ];

  for (const url of candidates) {
    try {
      const html = await get(url, 5000);
      if (!html.includes("404") && html.length > 1000) {
        const src = extractEmbed(html);
        if (src) return src;
      }
    } catch { /* try next */ }
  }

  // Fallback: scan episode list from show page
  const showHtml = await get(showUrl, 5000).catch(() => "");
  const epRe =
    /href="(https?:\/\/faselhd\.cam\/[^"]*(?:episode|ep)[^"]+)"/gi;
  const epLinks: string[] = [];
  let em: RegExpExecArray | null;
  while ((em = epRe.exec(showHtml)) !== null) epLinks.push(em[1]!);

  const epLink = epLinks.find((l) => {
    const n = parseInt(l.match(/(?:episode|ep)-?(\d+)/i)?.[1] ?? "0");
    return n === e;
  });
  if (epLink) {
    return extractEmbed(await get(epLink, 5000).catch(() => ""));
  }
  return null;
}

// ── Wecima ───────────────────────────────────────────────────────────────────
async function tryWecima(
  title: string,
  type: "movie" | "tv",
  season?: number,
  episode?: number,
): Promise<string | null> {
  const searchHtml = await get(
    `https://wecima.cam/?s=${encodeURIComponent(title)}`,
  );
  const keywords = title.split(/\s+/).filter((w) => w.length > 2);
  const showUrl = findBestLink(searchHtml, "wecima.cam", keywords);
  if (!showUrl) return null;

  if (type === "movie") {
    return extractEmbed(await get(showUrl));
  }

  const base = showUrl.replace(/\/$/, "");
  const slug = base.split("/").pop() ?? "";
  const s = season ?? 1;
  const e = episode ?? 1;

  const candidates = [
    `https://wecima.cam/episode/${slug}-season-${s}-episode-${e}/`,
    `${base}/season-${s}/episode-${e}/`,
    `https://wecima.cam/${slug}-season-${s}-episode-${e}/`,
  ];

  for (const url of candidates) {
    try {
      const html = await get(url, 5000);
      if (!html.includes("404") && html.length > 1000) {
        const src = extractEmbed(html);
        if (src) return src;
      }
    } catch { /* try next */ }
  }
  return null;
}

// ── Cimaclub ─────────────────────────────────────────────────────────────────
async function tryCimaclub(
  title: string,
  type: "movie" | "tv",
  season?: number,
  episode?: number,
): Promise<string | null> {
  const searchHtml = await get(
    `https://cimaclub.com/?s=${encodeURIComponent(title)}`,
  );
  const keywords = title.split(/\s+/).filter((w) => w.length > 2);
  const showUrl = findBestLink(searchHtml, "cimaclub.com", keywords);
  if (!showUrl) return null;

  if (type === "movie") {
    return extractEmbed(await get(showUrl));
  }

  const base = showUrl.replace(/\/$/, "");
  const s = season ?? 1;
  const e = episode ?? 1;

  const candidates = [
    `${base}/season-${s}/episode-${e}/`,
    `${base}-season-${s}-episode-${e}/`,
  ];

  for (const url of candidates) {
    try {
      const html = await get(url, 5000);
      if (!html.includes("404") && html.length > 1000) {
        const src = extractEmbed(html);
        if (src) return src;
      }
    } catch { /* try next */ }
  }
  return null;
}

// ── Public API ────────────────────────────────────────────────────────────────
export async function resolveArabicEmbed(
  title: string,
  type: "movie" | "tv",
  season?: number,
  episode?: number,
): Promise<string | null> {
  const cacheKey = `${type}:${title}:${season ?? ""}:${episode ?? ""}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.url;

  let url: string | null = null;

  for (const fn of [tryFaselhd, tryWecima, tryCimaclub]) {
    try {
      url = await fn(title, type, season, episode);
      if (url) break;
    } catch (err) {
      logger.warn({ err, title, type }, "Arabic embed resolver error");
    }
  }

  cache.set(cacheKey, { at: Date.now(), url });
  logger.info(
    { title, type, season, episode, found: !!url },
    url ? "Arabic embed resolved" : "Arabic embed not found",
  );
  return url;
}
