import { logger } from "./logger";

const SCOREBAT_FEED = "https://www.scorebat.com/video-api/v3/feed/";

let cache: { at: number; data: ScorebatFeed } | null = null;
const CACHE_TTL_MS = 1000 * 60 * 2;

export interface ScorebatVideo {
  title: string;
  embed: string;
}

export interface ScorebatMatch {
  title: string;
  competition: string;
  matchviewUrl?: string;
  thumbnail?: string;
  date: string;
  videos?: ScorebatVideo[];
}

export interface ScorebatFeed {
  response: ScorebatMatch[];
}

export async function fetchScorebatFeed(): Promise<ScorebatFeed> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.data;
  }

  try {
    const res = await fetch(SCOREBAT_FEED);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      logger.warn(
        { status: res.status, body: text.slice(0, 200) },
        "Scorebat error",
      );
      return { response: [] };
    }
    const data = (await res.json()) as ScorebatFeed;
    cache = { at: Date.now(), data };
    return data;
  } catch (err) {
    logger.warn({ err }, "Scorebat fetch failed");
    return { response: [] };
  }
}

export function isLiveMatch(match: ScorebatMatch): boolean {
  // Heuristic: Scorebat marks live videos with "LIVE" in title or recent date and live keywords
  const t = match.title.toUpperCase();
  if (t.includes("LIVE") || t.includes("بث") || t.includes("مباشر")) return true;

  if (match.videos?.some((v) => v.title.toUpperCase().includes("LIVE"))) {
    return true;
  }

  // Match date is within next/past 3 hours = live window
  const matchDate = new Date(match.date).getTime();
  if (!Number.isNaN(matchDate)) {
    const now = Date.now();
    const diffMs = now - matchDate;
    if (diffMs >= -30 * 60 * 1000 && diffMs <= 2.5 * 60 * 60 * 1000) {
      return true;
    }
  }
  return false;
}

export function extractEmbedSrc(embedHtml: string): string | null {
  // Scorebat returns an <iframe ... src="..."> string
  const m = embedHtml.match(/src=['"]([^'"]+)['"]/i);
  return m ? m[1]! : null;
}
