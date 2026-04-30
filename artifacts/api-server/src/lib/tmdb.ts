import { logger } from "./logger";

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p";

const TMDB_KEY = process.env["TMDB_API_KEY"];

if (!TMDB_KEY) {
  throw new Error("TMDB_API_KEY env var is required");
}

const apiKey: string = TMDB_KEY;

const cache = new Map<string, { at: number; data: unknown }>();
const CACHE_TTL_MS = 1000 * 60 * 5;

export async function tmdb<T = unknown>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T> {
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("language", "ar");
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, String(v));
    }
  }

  const cacheKey = url.toString();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.data as T;
  }

  const res = await fetch(url.toString());
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    logger.warn({ status: res.status, path, body: text.slice(0, 200) }, "TMDB error");
    throw new Error(`TMDB request failed: ${res.status}`);
  }
  const data = (await res.json()) as T;
  cache.set(cacheKey, { at: Date.now(), data });
  return data;
}

export function imgUrl(
  path: string | null | undefined,
  size: "w200" | "w342" | "w500" | "w780" | "original" = "w500",
): string | null {
  if (!path) return null;
  return `${IMG_BASE}/${size}${path}`;
}

export function posterUrl(path: string | null | undefined) {
  return imgUrl(path, "w500");
}

export function backdropUrl(path: string | null | undefined) {
  return imgUrl(path, "original");
}

export function stillUrl(path: string | null | undefined) {
  return imgUrl(path, "w500");
}

export function movieEmbedUrl(tmdbId: number): string {
  return `https://vidsrc.xyz/embed/movie/${tmdbId}`;
}

export function tvEpisodeEmbedUrl(
  tmdbId: number,
  seasonNumber: number,
  episodeNumber: number,
): string {
  return `https://vidsrc.xyz/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}`;
}

export function tvShowEmbedUrl(tmdbId: number): string {
  return `https://vidsrc.xyz/embed/tv/${tmdbId}`;
}

// TMDB raw types (partial)
export interface TmdbMovie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  vote_average?: number;
  genre_ids?: number[];
}

export interface TmdbTv {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
}

export interface TmdbPaged<T> {
  page: number;
  total_pages: number;
  total_results: number;
  results: T[];
}

export interface TmdbGenre {
  id: number;
  name: string;
}
