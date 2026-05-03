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

export interface EmbedSource {
  name: string;
  url: string;
  isArabic?: boolean | null;
}

/**
 * Hardcoded YouTube video IDs for Arabic series that are officially uploaded
 * on YouTube but not available on international embed providers.
 * Structure: { tmdbId: { season: { episode: youtubeVideoId } } }
 */
const YOUTUBE_TV_OVERRIDES: Record<number, Record<number, Record<number, string>>> = {
  // مسلسل عمر بن الخطاب (Omar Ibn Al-Khattab) — قناة تلفزيون قطر الرسمية
  58887: {
    1: {
      1:  "cu68afTJVlk",
      2:  "UO-mGxqGhUc",
      3:  "HxaeRdytSx8",
      4:  "0dSvPixujFI",
      5:  "cyKI6nZVGQQ",
      6:  "Rn2lRGPg4gg",
      7:  "gDCokG57ZeM",
      8:  "gjoUHLAvmx8",
      9:  "qe7APpD6B1w",
      10: "Jr5dMumcKaU",
      11: "nNK4es84vxI",
      12: "_nkexHzMPGs",
      13: "LKYXPkifeKs",
      14: "qW8OP7tq2yc",
      15: "OrbXoTzFgHI",
      16: "vHMHpDPG6n0",
      17: "Dd_qQ_myIxI",
      18: "HyY6h-0Spyo",
      19: "2j2TPA_k-TM",
      20: "3ouQLU1hBN8",
      21: "y9YN5-Lhu2w",
      22: "OKXY24kQIxA",
      23: "mEhp-_BhxQg",
      24: "1DDPbVBzEcQ",
      25: "n56UjGF3PNo",
      26: "jiSWcPsjk5U",
      27: "66lbDErXkns",
      28: "1riRoyyxqR0",
      29: "YkpPXO_r8P8",
      30: "GumhWIuNP6k",
    },
  },
};

export interface EmbedOpts {
  title?: string;
  originalLanguage?: string;
}

function arabicMovieSources(title: string): EmbedSource[] {
  const q = encodeURIComponent(title);
  return [
    {
      name: "أكوام",
      url: `https://akwam.to/search?q=${q}`,
      isArabic: true,
    },
    {
      name: "سيما كلوب",
      url: `https://cimaclub.com/?s=${q}`,
      isArabic: true,
    },
    {
      name: "ماي سيما",
      url: `https://mycima.tv/search/${q}`,
      isArabic: true,
    },
  ];
}

function arabicTvSources(title: string): EmbedSource[] {
  const q = encodeURIComponent(title);
  return [
    {
      name: "أكوام",
      url: `https://akwam.to/search?q=${q}`,
      isArabic: true,
    },
    {
      name: "سيما كلوب",
      url: `https://cimaclub.com/?s=${q}`,
      isArabic: true,
    },
    {
      name: "ماي سيما",
      url: `https://mycima.tv/search/${q}`,
      isArabic: true,
    },
  ];
}

export function movieEmbedSources(tmdbId: number, opts?: EmbedOpts): EmbedSource[] {
  const international: EmbedSource[] = [
    { name: "VidSrc PM",   url: `https://vidsrc.pm/embed/movie/${tmdbId}` },
    { name: "Smashy",      url: `https://player.smashy.stream/movie/${tmdbId}` },
    { name: "AutoEmbed",   url: `https://player.autoembed.cc/embed/movie/${tmdbId}` },
    { name: "Autoembed2",  url: `https://autoembed.co/movie/tmdb/${tmdbId}` },
    { name: "VidLink",     url: `https://vidlink.pro/movie/${tmdbId}?primaryColor=ad0000&secondaryColor=ffffff&iconColor=ffffff&autoplay=true` },
    { name: "VidJoy",      url: `https://vidjoy.pro/embed/movie/${tmdbId}` },
    { name: "VidSrc XYZ",  url: `https://vidsrc.xyz/embed/movie?tmdb=${tmdbId}` },
    { name: "VidSrc To",   url: `https://vidsrc.to/embed/movie/${tmdbId}` },
    { name: "PStream",     url: `https://pstream.net/embed/movie/${tmdbId}` },
    { name: "NontonGo",    url: `https://nontongo.win/embed/movie/${tmdbId}` },
    { name: "2Embed Skin", url: `https://www.2embed.skin/embedmovie/${tmdbId}` },
    { name: "VidSrc In",   url: `https://vidsrc.in/embed/movie?tmdb=${tmdbId}` },
    { name: "VidSrc Me",   url: `https://vidsrc.me/embed/movie?tmdb=${tmdbId}` },
    { name: "2Embed",      url: `https://www.2embed.cc/embed/${tmdbId}` },
  ];

  if (opts?.originalLanguage === "ar" && opts.title) {
    return [...arabicMovieSources(opts.title), ...international];
  }
  return international;
}

export function tvEpisodeEmbedSources(
  tmdbId: number,
  seasonNumber: number,
  episodeNumber: number,
  opts?: EmbedOpts,
): EmbedSource[] {
  // For Arabic content: VidSrc.to confirmed m3u8 stream for Arabic series — put it first.
  const internationalArabic: EmbedSource[] = [
    { name: "VidSrc To",   url: `https://vidsrc.to/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "NontonGo",    url: `https://nontongo.win/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "VidSrc PM",   url: `https://vidsrc.pm/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "PStream",     url: `https://pstream.net/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "Autoembed2",  url: `https://autoembed.co/tv/tmdb/${tmdbId}-${seasonNumber}-${episodeNumber}` },
    { name: "VidSrc Me",   url: `https://vidsrc.me/embed/tv?tmdb=${tmdbId}&season=${seasonNumber}&episode=${episodeNumber}` },
    { name: "VidSrc In",   url: `https://vidsrc.in/embed/tv?tmdb=${tmdbId}&season=${seasonNumber}&episode=${episodeNumber}` },
    { name: "VidSrc XYZ",  url: `https://vidsrc.xyz/embed/tv?tmdb=${tmdbId}&season=${seasonNumber}&episode=${episodeNumber}` },
    { name: "2Embed",      url: `https://www.2embed.cc/embedtv/${tmdbId}&s=${seasonNumber}&e=${episodeNumber}` },
    { name: "2Embed Skin", url: `https://www.2embed.skin/embedtv/${tmdbId}&s=${seasonNumber}&e=${episodeNumber}` },
    { name: "AutoEmbed",   url: `https://player.autoembed.cc/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "Smashy",      url: `https://player.smashy.stream/tv/${tmdbId}?s=${seasonNumber}&e=${episodeNumber}` },
    { name: "VidLink",     url: `https://vidlink.pro/tv/${tmdbId}/${seasonNumber}/${episodeNumber}?primaryColor=ad0000&secondaryColor=ffffff&iconColor=ffffff&autoplay=true` },
    { name: "VidJoy",      url: `https://vidjoy.pro/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
  ];

  const internationalDefault: EmbedSource[] = [
    { name: "VidSrc PM",   url: `https://vidsrc.pm/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "Smashy",      url: `https://player.smashy.stream/tv/${tmdbId}?s=${seasonNumber}&e=${episodeNumber}` },
    { name: "AutoEmbed",   url: `https://player.autoembed.cc/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "Autoembed2",  url: `https://autoembed.co/tv/tmdb/${tmdbId}-${seasonNumber}-${episodeNumber}` },
    { name: "VidLink",     url: `https://vidlink.pro/tv/${tmdbId}/${seasonNumber}/${episodeNumber}?primaryColor=ad0000&secondaryColor=ffffff&iconColor=ffffff&autoplay=true` },
    { name: "VidJoy",      url: `https://vidjoy.pro/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "NontonGo",    url: `https://nontongo.win/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "PStream",     url: `https://pstream.net/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "VidSrc XYZ",  url: `https://vidsrc.xyz/embed/tv?tmdb=${tmdbId}&season=${seasonNumber}&episode=${episodeNumber}` },
    { name: "VidSrc To",   url: `https://vidsrc.to/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}` },
    { name: "2Embed Skin", url: `https://www.2embed.skin/embedtv/${tmdbId}&s=${seasonNumber}&e=${episodeNumber}` },
    { name: "VidSrc In",   url: `https://vidsrc.in/embed/tv?tmdb=${tmdbId}&season=${seasonNumber}&episode=${episodeNumber}` },
    { name: "VidSrc Me",   url: `https://vidsrc.me/embed/tv?tmdb=${tmdbId}&season=${seasonNumber}&episode=${episodeNumber}` },
    { name: "2Embed",      url: `https://www.2embed.cc/embedtv/${tmdbId}&s=${seasonNumber}&e=${episodeNumber}` },
  ];

  // YouTube override: highest priority — official uploads on YouTube for Arabic series
  const ytId = YOUTUBE_TV_OVERRIDES[tmdbId]?.[seasonNumber]?.[episodeNumber];
  const youtubeSources: EmbedSource[] = ytId
    ? [{ name: "يوتيوب", url: `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0` }]
    : [];

  if (opts?.originalLanguage === "ar" && opts.title) {
    return [...youtubeSources, ...arabicTvSources(opts.title), ...internationalArabic];
  }
  return [...youtubeSources, ...internationalDefault];
}

export function movieEmbedUrl(tmdbId: number): string {
  return movieEmbedSources(tmdbId)[0]!.url;
}

export function tvEpisodeEmbedUrl(
  tmdbId: number,
  seasonNumber: number,
  episodeNumber: number,
): string {
  return tvEpisodeEmbedSources(tmdbId, seasonNumber, episodeNumber)[0]!.url;
}

export function tvShowEmbedUrl(tmdbId: number): string {
  return `https://vidsrc.cc/v2/embed/tv/${tmdbId}`;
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
