import { logger } from "./logger";

const YTS_MIRRORS = [
  "https://yts.mx/api/v2",
  "https://yts.am/api/v2",
  "https://yts.lt/api/v2",
  "https://yts.rs/api/v2",
  "https://yts.ag/api/v2",
];

const TRACKERS = [
  "udp://open.demonii.com:1337/announce",
  "udp://tracker.openbittorrent.com:80",
  "udp://tracker.coppersurfer.tk:6969",
  "udp://glotorrents.pw:6969/announce",
  "udp://tracker.opentrackr.org:1337/announce",
  "udp://torrent.gresille.org:80/announce",
  "udp://p4p.arenabg.com:1337",
  "udp://tracker.leechers-paradise.org:6969",
];

export interface YtsTorrent {
  url: string;
  hash: string;
  quality: string;
  type: string;
  seeds: number;
  peers: number;
  size: string;
  size_bytes: number;
}

export interface YtsMovie {
  id: number;
  imdb_code: string;
  title: string;
  title_english: string;
  year: number;
  torrents?: YtsTorrent[];
}

interface YtsResponse {
  status: string;
  status_message: string;
  data: {
    movie_count: number;
    movies?: YtsMovie[];
  };
}

interface CacheEntry {
  at: number;
  data: YtsMovie | null;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

export async function fetchYtsByImdb(imdbId: string): Promise<YtsMovie | null> {
  const hit = cache.get(imdbId);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.data;
  }

  for (const base of YTS_MIRRORS) {
    const url = `${base}/list_movies.json?query_term=${encodeURIComponent(
      imdbId,
    )}&limit=1`;
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(6000),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) {
        logger.debug({ status: res.status, base }, "YTS mirror non-ok");
        continue;
      }
      const json = (await res.json()) as YtsResponse;
      const movie = json.data?.movies?.[0] ?? null;
      cache.set(imdbId, { at: Date.now(), data: movie });
      return movie;
    } catch (err) {
      logger.debug({ err: String(err), base }, "YTS mirror failed");
      continue;
    }
  }
  logger.warn({ imdbId }, "All YTS mirrors failed");
  cache.set(imdbId, { at: Date.now(), data: null });
  return null;
}

export function buildMagnet(
  hash: string,
  title: string,
  quality: string,
): string {
  const dn = encodeURIComponent(`${title} [${quality}]`);
  const tr = TRACKERS.map((t) => `&tr=${encodeURIComponent(t)}`).join("");
  return `magnet:?xt=urn:btih:${hash}&dn=${dn}${tr}`;
}
