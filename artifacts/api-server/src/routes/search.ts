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
}

const router: IRouter = Router();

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

  const filtered = data.results
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => ({
      id: r.id,
      mediaType: r.media_type,
      title: r.media_type === "movie" ? (r.title ?? "") : (r.name ?? ""),
      overview: r.overview ?? "",
      posterUrl: posterUrl(r.poster_path),
      backdropUrl: backdropUrl(r.backdrop_path),
      releaseDate:
        r.media_type === "movie"
          ? (r.release_date ?? "")
          : (r.first_air_date ?? ""),
      voteAverage: r.vote_average ?? 0,
    }));

  res.json(
    SearchAllResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: filtered,
    }),
  );
});

export default router;
