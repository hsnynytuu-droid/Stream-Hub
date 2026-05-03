import { Router, type IRouter } from "express";
import {
  SearchAllQueryParams,
  SearchAllResponse,
} from "@workspace/api-zod";
import {
  tmdb,
  posterUrl,
  backdropUrl,
  type TmdbPaged,
} from "../lib/tmdb";

interface TmdbMultiResult {
  id: number;
  media_type: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  original_language?: string;
}

/** Strip Arabic diacritics (tashkeel) and normalise alef variants for fuzzy search */
function normaliseArabic(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0610-\u061A\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .trim();
}

function containsArabic(s: string): boolean {
  return /[\u0600-\u06FF]/.test(s);
}

const router: IRouter = Router();

function mapResult(r: TmdbMultiResult, mediaType: "movie" | "tv") {
  return {
    id: r.id,
    mediaType,
    title: mediaType === "movie" ? (r.title ?? "") : (r.name ?? ""),
    overview: r.overview ?? "",
    posterUrl: posterUrl(r.poster_path),
    backdropUrl: backdropUrl(r.backdrop_path),
    releaseDate:
      mediaType === "movie"
        ? (r.release_date ?? "")
        : (r.first_air_date ?? ""),
    voteAverage: r.vote_average ?? 0,
  };
}

router.get("/search", async (req, res): Promise<void> => {
  const q = SearchAllQueryParams.parse(req.query);
  if (!q.q.trim()) {
    res.json(
      SearchAllResponse.parse({
        page: 1,
        totalPages: 0,
        totalResults: 0,
        results: [],
      }),
    );
    return;
  }

  const data = await tmdb<TmdbPaged<TmdbMultiResult>>("/search/multi", {
    query: q.q,
    page: q.page,
    include_adult: "false",
  });

  let results = data.results.filter(
    (r) => r.media_type === "movie" || r.media_type === "tv",
  );

  // For Arabic queries with few results, also try each endpoint individually
  // with a normalised query (strips diacritics, normalises alef) to catch
  // series whose TMDB titles include harakat (e.g. "عُمَرْ‎" → "عمر").
  if (containsArabic(q.q) && results.length < 5 && q.page === 1) {
    const normQ = normaliseArabic(q.q);
    // Try just the first word as a shorter query — catches titles like "عُمَرْ‎"
    // which only store a single-word name but users search the full "عمر بن الخطاب"
    const shortQ = normQ.split(/\s+/)[0] ?? normQ;

    const [tvNorm, movieNorm, tvShort] = await Promise.allSettled([
      tmdb<TmdbPaged<TmdbMultiResult & { media_type: undefined }>>("/search/tv", {
        query: normQ,
        include_adult: "false",
      }),
      tmdb<TmdbPaged<TmdbMultiResult & { media_type: undefined }>>("/search/movie", {
        query: normQ,
        include_adult: "false",
      }),
      shortQ !== normQ
        ? tmdb<TmdbPaged<TmdbMultiResult & { media_type: undefined }>>("/search/tv", {
            query: shortQ,
            include_adult: "false",
          })
        : Promise.resolve(null),
    ]);

    const existingIds = new Set(results.map((r) => r.id));

    const extras: TmdbMultiResult[] = [];
    if (tvNorm.status === "fulfilled" && tvNorm.value) {
      (tvNorm.value.results ?? []).forEach((r) => {
        if (!existingIds.has(r.id)) {
          extras.push({ ...r, media_type: "tv" });
          existingIds.add(r.id);
        }
      });
    }
    if (movieNorm.status === "fulfilled" && movieNorm.value) {
      (movieNorm.value.results ?? []).forEach((r) => {
        if (!existingIds.has(r.id)) {
          extras.push({ ...r, media_type: "movie" });
          existingIds.add(r.id);
        }
      });
    }
    if (tvShort.status === "fulfilled" && tvShort.value) {
      (tvShort.value.results ?? []).forEach((r) => {
        if (!existingIds.has(r.id)) {
          extras.push({ ...r, media_type: "tv" });
          existingIds.add(r.id);
        }
      });
    }

    results = [...results, ...extras];
  }

  const filtered = results
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => mapResult(r, r.media_type as "movie" | "tv"));

  res.json(
    SearchAllResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: filtered.length,
      results: filtered,
    }),
  );
});

export default router;
