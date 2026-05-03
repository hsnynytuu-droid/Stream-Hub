import { logger } from "./logger";

const YT_CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const ytCache = new Map<string, { at: number; videoId: string | null }>();

const YT_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept-Language": "ar,en-US;q=0.9,en;q=0.8",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
};

async function scrapeYouTubeIds(query: string): Promise<string[]> {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=ar`;
  try {
    const res = await fetch(url, { headers: YT_HEADERS });
    if (!res.ok) return [];
    const html = await res.text();
    const matches = [...html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)].map(
      (m) => m[1]!,
    );
    return [...new Set(matches)].slice(0, 6);
  } catch (err) {
    logger.warn({ err, query }, "YouTube scrape failed");
    return [];
  }
}

async function isEmbeddable(videoId: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      { headers: YT_HEADERS },
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function searchYouTubeId(query: string): Promise<string | null> {
  const cacheKey = query.trim().toLowerCase();
  const hit = ytCache.get(cacheKey);
  if (hit && Date.now() - hit.at < YT_CACHE_TTL_MS) return hit.videoId;

  const ids = await scrapeYouTubeIds(query);
  for (const id of ids) {
    if (await isEmbeddable(id)) {
      ytCache.set(cacheKey, { at: Date.now(), videoId: id });
      logger.info({ query, videoId: id }, "YouTube ID found");
      return id;
    }
  }
  ytCache.set(cacheKey, { at: Date.now(), videoId: null });
  return null;
}

export async function findYouTubeTvId(
  title: string,
  season: number,
  episode: number,
): Promise<string | null> {
  const queries = [
    `مسلسل ${title} الموسم ${season} الحلقة ${episode} كاملة`,
    `${title} الحلقة ${episode} كاملة`,
    `${title} season ${season} episode ${episode} full`,
  ];
  for (const q of queries) {
    const id = await searchYouTubeId(q);
    if (id) return id;
  }
  return null;
}

export async function findYouTubeMovieId(
  title: string,
  year?: number | null,
): Promise<string | null> {
  const yr = year ? ` ${year}` : "";
  const queries = [
    `فيلم ${title} كامل${yr}`,
    `${title} فيلم عربي كامل`,
    `${title} full movie${yr}`,
  ];
  for (const q of queries) {
    const id = await searchYouTubeId(q);
    if (id) return id;
  }
  return null;
}
